// Fluke Atlas — Windows desktop shell (Electron). The UI is the shared web bundle in ./app.
// Privileged work (files, dialogs, external links) happens here behind a narrow, validated IPC surface.
'use strict';
const { app, BrowserWindow, ipcMain, dialog, shell, nativeTheme, screen, session, Menu } = require('electron');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');

const SELFTEST = (process.argv.find(a => a.startsWith('--self-test=')) || '').slice(12);
if (SELFTEST) app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'fluke-selftest-')));
const STORE_KEYS = new Set(['prefs', 'resume', 'drafts', 'notes', 'exps', 'journal', 'pseed', 'remote', 'ai']);
const MAX_JSON = 50 * 1024 * 1024, MAX_IMPORT = 20 * 1024 * 1024;
const BG = { dark: '#101419', light: '#EDF2F5', contrast: '#000000', 'contrast-light': '#FFFFFF' };
const dataDir = () => path.join(app.getPath('userData'), 'data');
const winStateFile = () => path.join(app.getPath('userData'), 'window.json');
let win = null, closeReady = false;

if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

/* ---------- atomic, durable JSON store (one file per key, previous copy kept as .bak) ---------- */
async function writeAtomic(file, text) {
  const tmp = `${file}.${process.pid}.tmp`;
  const fh = await fsp.open(tmp, 'w');
  try { await fh.writeFile(text, 'utf8'); await fh.sync(); } finally { await fh.close(); }
  try { await fsp.copyFile(file, file + '.bak'); } catch (e) { /* first write */ }
  await fsp.rename(tmp, file);
}
async function loadAll() {
  const out = {}; await fsp.mkdir(dataDir(), { recursive: true });
  for (const k of STORE_KEYS) {
    for (const f of [path.join(dataDir(), k + '.json'), path.join(dataDir(), k + '.json.bak')]) {
      try { const t = await fsp.readFile(f, 'utf8'); JSON.parse(t); out[k] = t; break; } catch (e) { /* missing or damaged → try backup */ }
    }
  }
  return out;
}
function readPrefsSync() { try { return JSON.parse(fs.readFileSync(path.join(dataDir(), 'prefs.json'), 'utf8')); } catch (e) { return {}; } }
function bgFor(p) { const dark = nativeTheme.shouldUseDarkColors; const th = p.theme === 'light' ? 'light' : p.theme === 'system' ? (dark ? 'dark' : 'light') : p.theme === 'contrast' ? (dark ? 'contrast' : 'contrast-light') : 'dark'; return BG[th]; }

/* ---------- window bounds that survive monitor changes ---------- */
function visibleOnSomeDisplay(b) {
  return screen.getAllDisplays().some(d => { const a = d.workArea; return b.x < a.x + a.width - 80 && b.x + b.width > a.x + 80 && b.y >= a.y - 10 && b.y < a.y + a.height - 60; });
}
function loadBounds() {
  try { const s = JSON.parse(fs.readFileSync(winStateFile(), 'utf8')); if (s.bounds && visibleOnSomeDisplay(s.bounds)) return s; } catch (e) { }
  const wa = screen.getPrimaryDisplay().workAreaSize; return { bounds: { width: Math.min(1440, wa.width), height: Math.min(900, wa.height) }, maximized: false };
}
function saveBounds() { if (!win || win.isDestroyed()) return; try { fs.mkdirSync(app.getPath('userData'), { recursive: true }); fs.writeFileSync(winStateFile(), JSON.stringify({ bounds: win.getNormalBounds(), maximized: win.isMaximized() })); } catch (e) { } }
function ensureOnScreen() { if (!win || win.isDestroyed()) return; const b = win.getBounds(); if (!visibleOnSomeDisplay(b)) { const wa = screen.getPrimaryDisplay().workArea; win.setBounds({ x: wa.x + 40, y: wa.y + 40, width: Math.min(b.width, wa.width - 80), height: Math.min(b.height, wa.height - 80) }); } }

function createWindow() {
  const st = loadBounds();
  win = new BrowserWindow({
    ...st.bounds, minWidth: 360, minHeight: 480, show: false, title: 'Fluke Atlas',
    backgroundColor: bgFor(readPrefsSync()), autoHideMenuBar: true,
    icon: path.join(__dirname, 'app', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, webSecurity: true, spellcheck: false, devTools: !app.isPackaged || !!SELFTEST }
  });
  if (st.maximized) win.maximize();
  win.once('ready-to-show', () => { if (!SELFTEST) win.show(); });
  win.on('close', e => {
    saveBounds();
    if (closeReady || SELFTEST) return;
    e.preventDefault(); win.webContents.send('app:before-close');
    setTimeout(() => { closeReady = true; if (win && !win.isDestroyed()) win.close(); }, 2000);
  });
  win.on('closed', () => { win = null; });
  // lock navigation to the bundled app; external citations open in the default browser after validation
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) { e.preventDefault(); openExternalSafe(url); } });
  win.webContents.setWindowOpenHandler(({ url }) => { openExternalSafe(url); return { action: 'deny' }; });
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  if (SELFTEST) runSelfTest();
}
function openExternalSafe(url) { try { const u = new URL(url); if (u.protocol === 'https:' && !u.username && !u.password) shell.openExternal(u.toString()); } catch (e) { } }

/* ---------- IPC: each channel validates its input ---------- */
ipcMain.on('app:info', e => { e.returnValue = { platform: 'windows', version: app.getVersion(), electron: process.versions.electron, dataDir: dataDir(), packaged: app.isPackaged, portable: !!process.env.PORTABLE_EXECUTABLE_DIR }; });
ipcMain.handle('store:loadAll', () => loadAll());
ipcMain.handle('store:write', async (_e, key, json) => {
  if (!STORE_KEYS.has(key) || typeof json !== 'string' || json.length > MAX_JSON) return { ok: false };
  try { JSON.parse(json); await fsp.mkdir(dataDir(), { recursive: true }); await writeAtomic(path.join(dataDir(), key + '.json'), json); return { ok: true }; } catch (e) { return { ok: false }; }
});
ipcMain.handle('files:save', async (_e, req) => {
  if (!req || typeof req.name !== 'string' || typeof req.text !== 'string' || req.text.length > MAX_JSON) return { ok: false };
  const name = path.basename(req.name).replace(/[^\w.\- ]+/g, '_').slice(0, 120) || 'fluke-atlas.json';
  const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('documents'), name), filters: [{ name: 'JSON', extensions: ['json'] }] });
  if (r.canceled || !r.filePath) return { ok: false, canceled: true };
  try { await writeAtomic(r.filePath, req.text); return { ok: true, path: r.filePath }; } catch (e) { return { ok: false }; }
});
ipcMain.handle('files:open', async () => {
  const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: 'JSON', extensions: ['json'] }] });
  if (r.canceled || !r.filePaths[0]) return { ok: false, canceled: true };
  try { const st = await fsp.stat(r.filePaths[0]); if (st.size > MAX_IMPORT) return { ok: false, tooBig: true }; return { ok: true, name: path.basename(r.filePaths[0]), text: await fsp.readFile(r.filePaths[0], 'utf8') }; } catch (e) { return { ok: false }; }
});
ipcMain.on('shell:open', (_e, url) => { if (typeof url === 'string') openExternalSafe(url); });
ipcMain.on('theme:set', (_e, v) => {
  if (!v || !win) return;
  const theme = ['dark', 'light'].includes(v.theme) ? v.theme : 'system';
  nativeTheme.themeSource = theme;
  if (typeof v.background === 'string' && /^#[0-9a-f]{6}$/i.test(v.background)) win.setBackgroundColor(v.background);
});
ipcMain.on('app:close-ready', () => { closeReady = true; if (win && !win.isDestroyed()) win.close(); });

/* ---------- packaged-launch self test (used by CI on the Windows runner) ---------- */
function runSelfTest() {
  const result = { ok: false, started: new Date().toISOString(), version: app.getVersion(), checks: {} };
  const finish = code => { try { fs.writeFileSync(SELFTEST, JSON.stringify(result, null, 2)); } catch (e) { } app.exit(code); };
  const to = setTimeout(() => { result.error = 'timeout'; finish(1); }, 45000);
  win.webContents.on('console-message', (...args) => {
    const msg = typeof args[0] === 'object' && args[0] && args[0].message ? args[0].message : args[2];
    if (typeof msg === 'string' && msg.startsWith('FLUKE_SELFTEST ')) result.boot = JSON.parse(msg.slice(15));
  });
  win.webContents.on('did-finish-load', async () => {
    try {
      await new Promise(r => setTimeout(r, 1500));
      const js = `(async () => { const A = window.__atlas; const s = A.state;
        const ok = await A.Store.set('notes', [{ id: 'selftest', text: 'self test', created: 1, updated: 1, target: { type: 'general' } }]);
        return { platform: A.Platform.kind, view: s.view, caseId: s.caseId, playing: s.playing, lang: s.lang, theme: document.documentElement.dataset.theme,
          cases: A.CASES.length, playable: A.coverage().playable, storeWrite: ok, hasNodeAccess: typeof require !== 'undefined' || typeof process !== 'undefined' }; })()`;
      result.checks = await win.webContents.executeJavaScript(js);
      const onDisk = JSON.parse(fs.readFileSync(path.join(dataDir(), 'notes.json'), 'utf8'));
      result.checks.persistedToDisk = Array.isArray(onDisk) && onDisk[0] && onDisk[0].id === 'selftest';
      const c = result.checks;
      result.ok = !!(result.boot && result.boot.ok && c.platform === 'windows' && c.caseId === 'kyoto-kokura-1945' && c.playing === false && c.lang === 'tr' && c.cases >= 107 && c.storeWrite && c.persistedToDisk && !c.hasNodeAccess);
    } catch (e) { result.error = String(e); }
    clearTimeout(to); finish(result.ok ? 0 : 1);
  });
}

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((_wc, _perm, cb) => cb(false));
  Menu.setApplicationMenu(null);
  createWindow();
  screen.on('display-removed', ensureOnScreen); screen.on('display-metrics-changed', ensureOnScreen);
});
app.on('window-all-closed', () => app.quit());
