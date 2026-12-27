/* ===== Fluke Atlas — core =====
   Order of modules (concatenated by scripts/build-web.mjs inside one IIFE):
   core · visuals · alternatives helpers · notes · assistant · concept lab · practice engine ·
   shell · atlas views · practice view · render · playback · events · boot.
   Adding a case: put a new object with the same schema in web/src/data/*.js — no player code changes
   (see docs/AUTHORING.md and `npm run validate`). */

/* ---------- small helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const mulberry32 = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const trunc = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
/* Turkish-aware search folding: İ/I/ı → i, ş → s, ğ → g, ç → c, ö → o, ü → u, other diacritics stripped */
const fold = s => String(s ?? '').replace(/İ/g, 'i').replace(/I/g, 'ı').toLocaleLowerCase('tr').replace(/ı/g, 'i')
  .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ç/g, 'c').replace(/ö/g, 'o').replace(/ü/g, 'u');
const APP_VERSION = typeof __FA_VERSION__ !== 'undefined' ? __FA_VERSION__ : 'dev';
const SCHEMA_VERSION = 2;

/* ---------- PLATFORM: the single boundary for native storage, files, sharing, Back and window chrome ----------
   web      : localStorage + download link + <input type=file> + history API
   windows  : window.flukeNative (Electron preload, typed IPC) → atomic JSON files in the per-user data folder
   android  : Capacitor Filesystem (Directory.Data, write-to-temp + rename) + Share + App backButton */
const FAIL_STORE = /[?&]failstore=1/.test(location.search);
const NATIVE = window.flukeNative || null;
const CAP = (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) ? window.Capacitor : null;
const capPlugin = n => (CAP && CAP.Plugins && CAP.Plugins[n]) || null;
const STORE_KEYS = ['prefs', 'resume', 'drafts', 'notes', 'exps', 'journal', 'pseed', 'remote', 'ai'];

const WebBackend = {
  async loadAll() { const o = {}; for (const k of STORE_KEYS) { try { const v = localStorage.getItem('fa.' + k); if (v != null) o[k] = v; } catch (e) { } } return o; },
  async write(k, json) { try { localStorage.setItem('fa.' + k, json); return localStorage.getItem('fa.' + k) === json; } catch (e) { return false; } }
};
const ElectronBackend = {
  async loadAll() { return NATIVE.store.loadAll(); },
  async write(k, json) { try { const r = await NATIVE.store.write(k, json); return !!(r && r.ok); } catch (e) { return false; } }
};
const AndroidBackend = {
  fs: () => capPlugin('Filesystem'),
  async loadAll() {
    const fs = this.fs(); const o = {};
    for (const k of STORE_KEYS) {
      for (const name of [`fluke/${k}.json`, `fluke/${k}.json.bak`]) {
        try { const r = await fs.readFile({ path: name, directory: 'DATA', encoding: 'utf8' }); JSON.parse(r.data); o[k] = r.data; break; } catch (e) { /* missing or damaged: try backup */ }
      }
    }
    return o;
  },
  async write(k, json) {
    const fs = this.fs(); const base = `fluke/${k}.json`;
    try {
      await fs.writeFile({ path: base + '.tmp', data: json, directory: 'DATA', encoding: 'utf8', recursive: true });
      const back = await fs.readFile({ path: base + '.tmp', directory: 'DATA', encoding: 'utf8' });
      if (back.data !== json) return false;
      try { await fs.copy({ from: base, to: base + '.bak', directory: 'DATA', toDirectory: 'DATA' }); } catch (e) { /* first write */ }
      try { await fs.deleteFile({ path: base, directory: 'DATA' }); } catch (e) { }
      await fs.rename({ from: base + '.tmp', to: base, directory: 'DATA', toDirectory: 'DATA' });
      return true;
    } catch (e) { return false; }
  }
};

const Platform = {
  kind: NATIVE ? 'windows' : (CAP && capPlugin('Filesystem')) ? 'android' : 'web',
  backend: null,
  /* small, settings-only mirror used before the first paint (theme without a flash) */
  mirrorPrefs(p) { try { localStorage.setItem('fa.prefs.mirror', JSON.stringify({ theme: p.theme, lang: p.lang, contrast: p.contrast })); } catch (e) { } },
  async saveFile(name, text, mime = 'application/json') {
    if (NATIVE) { try { const r = await NATIVE.files.save({ name, text }); return r && r.ok ? { ok: true, where: r.path } : { ok: false, canceled: !!(r && r.canceled) }; } catch (e) { return { ok: false }; } }
    const fs = capPlugin('Filesystem'), share = capPlugin('Share');
    if (CAP && fs && share) {
      try {
        const w = await fs.writeFile({ path: 'exports/' + name, data: text, directory: 'CACHE', encoding: 'utf8', recursive: true });
        await share.share({ title: name, files: [w.uri], dialogTitle: name });
        return { ok: true, where: 'share' };
      } catch (e) { return { ok: false, canceled: /cancel/i.test(String(e && e.message)) }; }
    }
    try {
      const blob = new Blob([text], { type: mime + ';charset=utf-8' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800); return { ok: true, where: 'download' };
    } catch (e) { return { ok: false }; }
  },
  /* resolves { ok, name, text } — the text is treated as untrusted data by the importer */
  openFile() {
    if (NATIVE) return NATIVE.files.open().catch(() => ({ ok: false }));
    return new Promise(resolve => {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json'; inp.style.display = 'none';
      inp.addEventListener('change', () => { const f = inp.files && inp.files[0]; if (!f) { resolve({ ok: false, canceled: true }); return; } if (f.size > 20e6) { resolve({ ok: false, tooBig: true }); return; } f.text().then(text => resolve({ ok: true, name: f.name, text }), () => resolve({ ok: false })); inp.remove(); });
      document.body.appendChild(inp); inp.click();
    });
  },
  openExternal(url) {
    if (!/^https:\/\/[^\s"'<>]+$/i.test(url)) return;
    if (NATIVE) { NATIVE.openExternal(url); return; }
    const br = capPlugin('Browser'); if (br) { br.open({ url }); return; }
    window.open(url, '_blank', 'noopener,noreferrer');
  },
  setChrome(theme, colors) {
    if (NATIVE && NATIVE.setTheme) NATIVE.setTheme({ theme, background: colors.bg });
    /* Android: SystemBars (Capacitor core) sets light/dark system-bar content to match the theme */
    const bars = capPlugin('SystemBars'); if (bars) { try { bars.setStyle({ style: theme === 'light' ? 'LIGHT' : 'DARK' }); } catch (e) { } }
  },
  pushBack() { if (this.kind === 'web') { try { history.pushState({ fa: 1 }, ''); } catch (e) { } } },
  onBack(fn) {
    const app = capPlugin('App');
    if (app) app.addListener('backButton', () => { if (!fn('hardware')) app.exitApp(); });
    else window.addEventListener('popstate', () => fn('history'));
  },
  onBackground(fn) {
    document.addEventListener('visibilitychange', () => { if (document.hidden) fn(); });
    const app = capPlugin('App'); if (app) app.addListener('pause', fn);
    window.addEventListener('pagehide', fn);
  },
  info() { return NATIVE && NATIVE.info ? NATIVE.info : { platform: this.kind }; }
};

/* ---------- durable store: in-memory cache, writes report success only after the backend confirms ---------- */
const Store = {
  cache: {},
  async init() {
    Platform.backend = Platform.kind === 'windows' ? ElectronBackend : Platform.kind === 'android' ? AndroidBackend : WebBackend;
    let raw = {};
    try { raw = await Platform.backend.loadAll(); } catch (e) { raw = {}; }
    for (const k of Object.keys(raw)) { try { this.cache[k] = JSON.parse(raw[k]); } catch (e) { /* damaged record is ignored, never overwritten until the user saves */ } }
  },
  get(k, d) { return this.cache[k] === undefined ? d : this.cache[k]; },
  async set(k, v) {
    if (FAIL_STORE) return false;
    let json; try { json = JSON.stringify(v); } catch (e) { return false; }
    const ok = await Platform.backend.write(k, json);
    if (ok) this.cache[k] = JSON.parse(json);
    return ok;
  }
};

/* ---------- state (filled by initState after the store has loaded) ---------- */
const sysReduce = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const sysDark = () => !(window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches);
const THEMES = ['tm', 'tm-dark', 'system', 'dark', 'light', 'contrast'];
let state = null;

function migratePrefs(p) {
  const out = { ...(p || {}) };
  /* v0 prototype stored theme 'dark' | 'light' explicitly: those stay explicit choices */
  if (!THEMES.includes(out.theme)) out.theme = 'tm';
  /* v0.3: Trader Math look is applied once; the older themes stay selectable in Settings */
  if (!out.tm03) { out.theme = 'tm'; out.tm03 = true; }
  out.lang = out.lang === 'en' ? 'en' : 'tr';
  if (!['normal', 'reduced'].includes(out.motion)) out.motion = undefined;
  out.tourDone = !!out.tourDone;
  out.inspW = clamp(+out.inspW || 340, 300, 520);
  out.fs = clamp(+out.fs || 15, 13, 19);
  out.catCollapsed = !!out.catCollapsed; out.inspCollapsed = !!out.inspCollapsed;
  out.schema = SCHEMA_VERSION;
  return out;
}

function initState() {
  const prefs = migratePrefs(Store.get('prefs', {}));
  const r = Store.get('resume', null);
  const startCase = r && byId(r.caseId) ? r.caseId : CASES[0].id;
  const sc = byId(startCase);
  state = {
    lang: prefs.lang, theme: prefs.theme, motion: prefs.motion || (sysReduce() ? 'reduced' : 'normal'), motionExplicit: !!prefs.motion,
    tourDone: prefs.tourDone, tm03: true, fs: prefs.fs, tourStep: 0, inspW: prefs.inspW, catCollapsed: prefs.catCollapsed, inspCollapsed: prefs.inspCollapsed,
    view: r && ['atlas', 'concepts', 'practice', 'notes'].includes(r.view) ? r.view : 'atlas',
    caseId: startCase, sceneIdx: r && isPlayable(sc) ? clamp(r.sceneIdx | 0, 0, sc.scenes.length - 1) : 0,
    playing: false, speed: 1, elapsed: 0, animate: true,
    stageTab: r && ['scene', 'causes', 'alt'].includes(r.stageTab) ? r.stageTab : 'scene', know: 'then',
    edgeId: r ? r.edgeId || null : null, bpId: r ? r.bpId || null : null, cmp: null, altPane: r ? r.altPane || 'hist' : 'hist', sharedOpen: false,
    catTab: r && r.catTab === 'coverage' ? 'coverage' : 'cases', coverageFull: !!(r && r.coverageFull), cvSel: null,
    q: '', type: 'all', onlyPlayable: false, srcFilter: 'all', chFilter: 'all',
    rightTab: r && r.rightTab === 'assistant' ? 'assistant' : 'source', drawer: null, dialog: null,
    drafts: Store.get('drafts', {}) || {}, armedDelete: null, editNote: null, undo: null,
    chat: { msgs: [], mode: 'case', off: {}, noteCtx: [], pending: null, busy: false, error: null },
    pchat: { msgs: [] },
    remote: Store.get('remote', { url: '', enabled: false, practice: false }),
    notes: Store.get('notes', []), exps: Store.get('exps', []), journal: Store.get('journal', []),
    expSel: [], customPreview: false, toyOut: null,
    chOpen: r && r.chOpen ? r.chOpen : {}, zoom: 1, pan: { x: 0, y: 0 }, allLabels: false, edgeList: false,
    hlClaim: null, tickFrom: null, search: { q: '', sel: 0 }, sceneList: false,
    concept: { tab: r && r.conceptTab || 'sens', sens: null, sensRun: false, path: [], pathStopped: false, hind: { stage: 0 }, table: false, pathList: false },
    practice: { setting: 'book', goal: 'g_open', situation: 'v_random', sitA: 'v_open', sitB: 'v_leaving', compare: false, active: false, ended: false, completed: false, paused: false, msgs: [], cmp: null, seed: Store.get('pseed', 7), fb: true, ps: null, tried: {} },
    importPreview: null, layout: 'desk'
  };
}
const t = (k, ...a) => { const v = (UI[state.lang] && UI[state.lang][k]) ?? UI.tr[k] ?? k; return typeof v === 'function' ? v(...a) : v; };
const tx = o => (o == null ? '' : typeof o === 'string' ? o : (o[state.lang] ?? o.tr ?? ''));
const TR = () => state.lang === 'tr';
const resolvedTheme = () => state.theme === 'system' ? (sysDark() ? 'dark' : 'light') : state.theme === 'contrast' ? (sysDark() ? 'contrast' : 'contrast-light') : state.theme;
function prefsObj() { return { schema: SCHEMA_VERSION, tm03: true, fs: state.fs, lang: state.lang, theme: state.theme, motion: state.motionExplicit ? state.motion : undefined, tourDone: state.tourDone, inspW: state.inspW, catCollapsed: state.catCollapsed, inspCollapsed: state.inspCollapsed }; }
function savePrefs() { const p = prefsObj(); Platform.mirrorPrefs(p); return Store.set('prefs', p); }

/* ---------- data helpers ---------- */
const byId = id => CASES.find(c => c.id === id);
const isPlayable = c => !!(c && c.scenes && c.scenes.length >= 2);
const isHist = c => c.type === 'historical' || c.type === 'natural';
const cur = () => byId(state.caseId);
const curScene = () => { const c = cur(); return isPlayable(c) ? c.scenes[state.sceneIdx] : null; };
const srcTitle = id => (SOURCES[id] ? SOURCES[id].title : id);
const pagesStr = arr => { if (!arr || !arr.length) return '—'; const s = [...new Set(arr)].sort((a, b) => a - b); const out = []; let a = s[0], p = s[0]; for (let i = 1; i <= s.length; i++) { if (s[i] === p + 1) { p = s[i]; continue; } out.push(a === p ? '' + a : a + '–' + p); a = p = s[i]; } return out.join(', '); };
const scenePdf = sc => pagesStr(sc.refs.filter(r => r.s === 'book' && r.pdf).map(r => r.pdf));
const announce = msg => { const l = $('#live'); if (l) { l.textContent = ''; setTimeout(() => { l.textContent = msg; }, 30); } };
function toast(msg, kind, action) {
  const host = $('#toasts') || document.body;
  const el = document.createElement('div'); el.className = 'toast ' + (kind === true || kind === 'ok' ? 'ok' : kind === 'err' || kind === undefined ? 'err' : kind);
  el.setAttribute('role', kind === 'err' || kind === undefined ? 'alert' : 'status');
  const icon = document.createElement('span'); icon.className = 'ti'; icon.setAttribute('aria-hidden', 'true'); icon.textContent = (kind === true || kind === 'ok') ? '✓' : kind === 'info' ? 'i' : '!';
  const m = document.createElement('span'); m.textContent = msg; el.append(icon, m);
  if (action) { const b = document.createElement('button'); b.className = 'btn small'; b.textContent = action.label; b.addEventListener('click', () => { action.run(); el.remove(); }); el.append(b); }
  host.appendChild(el); setTimeout(() => el.remove(), action ? 7000 : 3600);
}
/* writes report success only after storage confirms; failures keep the editor text (callers keep drafts) */
async function persist(key, val) { const ok = await Store.set(key, val); if (!ok) toast(t('saveFail'), 'err'); return ok; }

/* ---------- coverage, computed from structured content ---------- */
const INV_REASONS = ['noScenes', 'noReview', 'noBranches', 'hold'];
function inventoryReasons(c) {
  const r = [];
  if (c.sensitive) r.push('hold');
  if (!isPlayable(c)) r.push('noScenes');
  if (isHist(c) && c.status === 'book') r.push('noReview');
  if (!(c.branchPoints && c.branchPoints.length) && (c.type === 'historical' || c.type === 'natural')) r.push('noBranches');
  return r;
}
function coverage() {
  const hist = CASES.filter(isHist);
  const byType = {}; CASES.forEach(c => { byType[c.type] = (byType[c.type] || 0) + 1; });
  const byStatus = {}; hist.forEach(c => { byStatus[c.status] = (byStatus[c.status] || 0) + 1; });
  const srcStatus = {}; Object.values(SOURCES).forEach(s => { srcStatus[s.status] = (srcStatus[s.status] || 0) + 1; });
  const playable = CASES.filter(isPlayable);
  return {
    chapters: CHAPTERS.filter(c => c.scanned).length, chaptersTotal: CHAPTERS.length,
    unique: CASES.length, hist: hist.length, byType, byStatus, srcStatus, sources: Object.keys(SOURCES).length,
    playable: playable.length,
    scenes: playable.reduce((n, c) => n + c.scenes.length, 0),
    edges: CASES.reduce((n, c) => n + (c.causes ? c.causes.edges.length : 0), 0),
    branchPoints: CASES.reduce((n, c) => n + (c.branchPoints ? c.branchPoints.length : 0), 0),
    branches: CASES.reduce((n, c) => n + (c.branchPoints || []).reduce((m, b) => m + b.branches.length, 0), 0),
    pending: hist.filter(c => c.status === 'book').length,
    checked: CASES.filter(c => c.status === 'checked').length,
    conflict: CASES.filter(c => c.status === 'conflict').length,
    sensitive: CASES.filter(c => c.sensitive).length,
    notPlayableHist: hist.filter(c => !isPlayable(c))
  };
}
