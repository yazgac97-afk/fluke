/* ===== Fluke Atlas — uygulama mantığı =====
   Düzen: Platform (depolama/dosya/geri) · durum · veri yardımcıları · görseller · görünümler · asistan sağlayıcıları · oynatma · olaylar.
   Yeni vaka eklemek: data*.js içine aynı şemada bir nesne eklemek yeterli; oynatıcı kodu değişmez. */
(() => {
'use strict';

/* ---------- küçük yardımcılar ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const mulberry32 = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const trunc = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);

/* ---------- PLATFORM: masaüstü/Android paketlerinde uyarlanacak tek yer ----------
   storage  → Electron/Tauri: dosya ya da SQLite; Capacitor: Preferences/Filesystem
   saveFile → Electron: dialog.showSaveDialog + fs; Capacitor: Filesystem + Share
   back     → Android donanım geri tuşu: Capacitor App.addListener('backButton') */
const FAIL_STORE = /[?&]failstore=1/.test(location.search);
const Platform = {
  storage: {
    get(k, d) { try { const v = localStorage.getItem('fa.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { if (FAIL_STORE) return false; try { localStorage.setItem('fa.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  },
  saveFile(name, text, mime = 'application/json') {
    try {
      const blob = new Blob([text], { type: mime + ';charset=utf-8' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800); return true;
    } catch (e) { return false; }
  },
  pushBack() { try { history.pushState({ fa: 1 }, ''); } catch (e) { } },
  onBack(fn) { window.addEventListener('popstate', fn); }
};

/* ---------- durum ---------- */
const prefs = Platform.storage.get('prefs', {});
const sysReduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const state = {
  lang: prefs.lang === 'en' ? 'en' : 'tr', theme: prefs.theme === 'light' ? 'light' : 'dark',
  motion: prefs.motion || (sysReduce ? 'reduced' : 'normal'),
  view: 'atlas', caseId: CASES[0].id, sceneIdx: 0, playing: false, speed: 1, elapsed: 0, animate: true,
  stageTab: 'scene', know: 'then', edgeId: null, bpId: null, cmp: null,
  catTab: 'cases', q: '', type: 'all', onlyPlayable: false, rightTab: 'source', drawer: null,
  drafts: {}, armedDelete: null, editNote: null,
  chat: { msgs: [], mode: 'case', provider: 'local', off: {}, noteCtx: [] },
  notes: Platform.storage.get('notes', []), exps: Platform.storage.get('exps', []), journal: Platform.storage.get('journal', []),
  expSel: [], customPreview: false, toyOut: null,
  chOpen: {}, zoom: 1, hlClaim: null, tourDone: !!prefs.tourDone, tourStep: 0, tickFrom: null, settingsOpen: false,
  concept: { tab: 'sens', sens: null, sensRun: false, path: [], pathStopped: false, hind: { stage: 0 } },
  practice: { setting: 'book', goal: 'g_open', situation: 'v_random', sitA: 'v_open', sitB: 'v_leaving', compare: false, active: false, ended: false, completed: false, msgs: [], cmp: null, seed: Platform.storage.get('pseed', 7), fb: true, ps: null, tried: {} }
};
const t = (k, ...a) => { const v = (UI[state.lang] && UI[state.lang][k]) ?? UI.tr[k] ?? k; return typeof v === 'function' ? v(...a) : v; };
const tx = o => (o == null ? '' : typeof o === 'string' ? o : (o[state.lang] ?? o.tr ?? ''));
const savePrefs = () => Platform.storage.set('prefs', { lang: state.lang, theme: state.theme, motion: state.motion, tourDone: state.tourDone });

/* ---------- veri yardımcıları ---------- */
const byId = id => CASES.find(c => c.id === id);
const isPlayable = c => !!(c && c.scenes && c.scenes.length >= 2);
const isHist = c => c.type === 'historical' || c.type === 'natural';
const cur = () => byId(state.caseId);
const curScene = () => { const c = cur(); return isPlayable(c) ? c.scenes[state.sceneIdx] : null; };
const srcTitle = id => (SOURCES[id] ? SOURCES[id].title : id);
const pagesStr = arr => { if (!arr || !arr.length) return '—'; const s = [...new Set(arr)].sort((a, b) => a - b); const out = []; let a = s[0], p = s[0]; for (let i = 1; i <= s.length; i++) { if (s[i] === p + 1) { p = s[i]; continue; } out.push(a === p ? '' + a : a + '–' + p); a = p = s[i]; } return out.join(', '); };
const scenePdf = sc => pagesStr(sc.refs.filter(r => r.s === 'book' && r.pdf).map(r => r.pdf));
const toast = (msg, ok) => { const el = document.createElement('div'); el.className = 'toast' + (ok ? ' ok' : ''); el.setAttribute('role', 'status'); el.textContent = msg; document.body.appendChild(el); setTimeout(() => el.remove(), 3200); };
const announce = msg => { const l = $('#live'); if (l) { l.textContent = ''; setTimeout(() => { l.textContent = msg; }, 30); } };
const persist = (key, val) => { const ok = Platform.storage.set(key, val); if (!ok) toast(t('saveFail')); return ok; };

function coverage() {
  const hist = CASES.filter(isHist);
  return {
    chapters: CHAPTERS.filter(c => c.scanned).length, chaptersTotal: CHAPTERS.length,
    unique: CASES.length, hist: hist.length,
    playable: CASES.filter(isPlayable).length,
    pending: hist.filter(c => c.status === 'book').length,
    conflict: CASES.filter(c => c.status === 'conflict').length,
    notPlayableHist: hist.filter(c => !isPlayable(c))
  };
}

/* ---------- görseller (SVG) ---------- */
const isNarrow = () => window.innerWidth <= 600;
const MONTHS = { tr: ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'], en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] };
function logistic(r, x0, n) { const a = [x0]; for (let i = 0; i < n; i++) a.push(r * a[i] * (1 - a[i])); return a; }
let FSC = 1;
function svgText(x, y, s, o = {}) { return `<text x="${x}" y="${y}" ${o.anchor ? `text-anchor="${o.anchor}"` : ''} font-size="${((o.size || 13) * FSC).toFixed(1)}" fill="${o.fill || 'var(--text)'}" ${o.weight ? `font-weight="${o.weight}"` : ''} ${o.cls ? `class="${o.cls}"` : ''}>${esc(s)}</text>`; }
function wrapLines(s, max) { const w = s.split(/\s+/); const out = []; let line = ''; for (const x of w) { if ((line + ' ' + x).trim().length > max) { if (line) out.push(line); line = x; } else line = (line + ' ' + x).trim(); } if (line) out.push(line); return out; }

function visualSVG(v, sc) {
  FSC = isNarrow() ? 1.08 : 1.22; try { return visualSVGInner(v, sc); } finally { FSC = 1; }
}
function visualSVGInner(v, sc) {
  const nar = isNarrow(); const W = nar ? 480 : 800, H = nar ? 360 : 350, CXm = W / 2; let g = '';
  const X = p => (nar ? 34 : 60) + p / 100 * (W - (nar ? 110 : 120)), Y = p => (nar ? 40 : 80) + p / 100 * (H - (nar ? 80 : 110));
  if (!v) v = { k: 'figure', big: sc.date, cap: sc.place };
  switch (v.k) {
    case 'ledger': {
      const LW = nar ? 400 : 440, lx = CXm - LW / 2, ly = nar ? 40 : 52;
      g += `<g class="fade-in"><rect x="${lx}" y="${ly}" width="${LW}" height="266" rx="4" fill="var(--panel)" stroke="var(--border)"/>`;
      g += svgText(CXm, ly + 30, tx(v.head), { anchor: 'middle', size: 13, fill: 'var(--text2)' });
      g += `<line x1="${lx + 20}" x2="${lx + LW - 20}" y1="${ly + 42}" y2="${ly + 42}" stroke="var(--border)"/>`;
      v.lines.forEach((l, i) => { g += `<g class="rise" style="animation-delay:${0.25 + i * 0.35}s">${svgText(lx + 24, ly + 80 + i * 40, tx(l), { size: 15 })}<line x1="${lx + 20}" x2="${lx + LW - 20}" y1="${ly + 92 + i * 40}" y2="${ly + 92 + i * 40}" stroke="var(--border)" stroke-dasharray="2 4"/></g>`; });
      g += `</g>`;
      if (v.stamp) g += `<g class="pop" style="animation-delay:1.3s" transform="rotate(-8 ${lx + LW - 110} ${ly + 230})"><rect x="${lx + LW - 215}" y="${ly + 212}" width="200" height="34" rx="3" fill="none" stroke="var(--warn)" stroke-width="2"/>${svgText(lx + LW - 115, ly + 235, tx(v.stamp), { anchor: 'middle', size: 13, fill: 'var(--warn)', weight: 700 })}</g>`;
      break;
    }
    case 'span': {
      const a = v.from, b = v.to, span = b - a || 1, x0 = nar ? 40 : 80, x1 = W - x0, y = nar ? 200 : 215;
      const px = yr => x0 + (yr - a) / span * (x1 - x0);
      g += `<line class="draw" x1="${x0}" y1="${y}" x2="${x1}" y2="${y}" stroke="var(--accent)" stroke-width="3"/>`;
      if (span <= 1.5) {
        for (let m = Math.ceil(a * 12); m <= Math.floor(b * 12); m++) { if (nar && m % 2) continue; const yr = m / 12; const xx = px(yr); g += `<line x1="${xx}" x2="${xx}" y1="${y - 5}" y2="${y + 5}" stroke="var(--text2)"/>` + svgText(xx, y + 22, MONTHS[state.lang][((m % 12) + 12) % 12], { anchor: 'middle', size: 11, fill: 'var(--text2)' }); }
      } else {
        const steps = [1, 2, 5, 10, 20, 50, 100, 200, 500]; const st = steps.find(s => span / s <= (nar ? 6 : 12)) || 1000;
        for (let yr = Math.ceil(a / st) * st; yr <= b; yr += st) { const xx = px(yr); g += `<line x1="${xx}" x2="${xx}" y1="${y - 5}" y2="${y + 5}" stroke="var(--text2)"/>` + svgText(xx, y + 22, String(yr), { anchor: 'middle', size: 11, fill: 'var(--text2)' }); }
      }
      v.marks.forEach((m, i) => { const xx = px(m[0]); const up = i % 2 === 0; g += `<g class="pop" style="animation-delay:${0.4 + i * 0.4}s"><circle cx="${xx}" cy="${y}" r="8" fill="var(--panel)" stroke="var(--accent)" stroke-width="3"/><line x1="${xx}" x2="${xx}" y1="${up ? y - 10 : y + 30}" y2="${up ? y - 38 : y + 52}" stroke="var(--text2)"/>${svgText(xx, up ? y - 46 : y + 68, tx(m[1]), { anchor: 'middle', size: 13 })}</g>`; });
      if (span >= 3) g += svgText(CXm, nar ? 90 : 120, `↔ ${Math.round(span)} ${state.lang === 'tr' ? 'yıl' : 'years'}`, { anchor: 'middle', size: 15, fill: 'var(--text2)', cls: 'fade-in' });
      break;
    }
    case 'net': {
      g += `<defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--text2)"/></marker></defs>`;
      v.links.forEach((l, i) => { const A = v.nodes[l[0]], B = v.nodes[l[1]]; const ax = X(A.x), ay = Y(A.y), bx = X(B.x), by = Y(B.y); const mx = (ax + bx) / 2, my = (ay + by) / 2; g += `<g class="fade-in" style="animation-delay:${0.3 + i * 0.3}s"><line class="draw" x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="var(--text2)" stroke-width="1.6" marker-end="url(#arr)"/>${tx(l[2]) ? `<rect x="${mx - 60}" y="${my - 11}" width="120" height="20" rx="3" fill="var(--inset)" stroke="var(--border)"/>` + svgText(mx, my + 4, trunc(tx(l[2]), 20), { anchor: 'middle', size: 11, fill: 'var(--text2)' }) : ''}</g>`; });
      v.nodes.forEach((n, i) => {
        const x = X(n.x), y = Y(n.y); const fill = n.hl ? 'var(--accent)' : 'var(--panel)'; const ink = n.hl ? 'var(--accent-ink)' : 'var(--text)';
        const label = tx(n.n); const lines = wrapLines(label, 22); const w = Math.min(230, Math.max(90, Math.max(...lines.map(l => l.length)) * 7.4 + 20)); const h = 18 + lines.length * 16;
        const shape = n.kind === 'person' ? `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${h / 2}" fill="${fill}" stroke="var(--accent)" stroke-width="1.5"/>`
          : n.kind === 'place' ? `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="2" fill="${fill}" stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="1 0"/><path d="M${x - w / 2 + 8},${y} l6,-6 l6,6 l-6,6z" fill="${ink}"/>`
            : `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="4" fill="${fill}" stroke="var(--border)" stroke-width="1.5"/>`;
        g += `<g class="pop" style="animation-delay:${i * 0.18}s">${shape}${lines.map((l, j) => svgText(x + (n.kind === 'place' ? 8 : 0), y - (lines.length - 1) * 8 + j * 16 + 4, l, { anchor: 'middle', size: 12.5, fill: ink })).join('')}</g>`;
      });
      break;
    }
    case 'places': {
      for (let i = 0; i < 9; i++) g += `<line x1="${30 + i * (W - 60) / 8}" x2="${30 + i * (W - 60) / 8}" y1="40" y2="330" stroke="var(--border)" stroke-width=".6" stroke-dasharray="1 5"/>`;
      for (let j = 0; j < 4; j++) g += `<line x1="30" x2="${W - 30}" y1="${60 + j * 80}" y2="${80 + j * 80}" stroke="var(--border)" stroke-width=".6" stroke-dasharray="1 5"/>`;
      g += `<defs><marker id="arr2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--accent)"/></marker></defs>`;
      (v.route || []).forEach((r, i) => { const A = v.pts[r[0]], B = v.pts[r[1]]; g += `<path class="draw" style="animation-delay:${0.3 + i * 0.5}s" d="M${X(A.x)},${Y(A.y)} Q${(X(A.x) + X(B.x)) / 2},${Math.min(Y(A.y), Y(B.y)) - 40} ${X(B.x)},${Y(B.y)}" fill="none" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#arr2)"/>`; });
      v.pts.forEach((p, i) => { const x = X(p.x), y = Y(p.y); g += `<g class="pop" style="animation-delay:${i * 0.3}s"><circle cx="${x}" cy="${y}" r="${p.hl ? 10 : 7}" fill="${p.hl ? 'var(--accent)' : 'var(--panel)'}" stroke="var(--accent)" stroke-width="2.5"/>${svgText(x + 16, y + 5, tx(p.n), { size: 14, weight: p.hl ? 700 : 400 })}</g>`; if (p.cloud) g += `<g class="pop drift" style="animation-delay:.8s" opacity=".85"><ellipse cx="${x - 10}" cy="${y - 4}" rx="44" ry="20" fill="var(--text2)"/><ellipse cx="${x + 26}" cy="${y - 12}" rx="34" ry="18" fill="var(--text2)"/><ellipse cx="${x + 8}" cy="${y + 8}" rx="40" ry="16" fill="var(--text2)"/></g>`; });
      break;
    }
    case 'figure': {
      g += svgText(CXm, 196, tx(v.big), { anchor: 'middle', size: nar ? 46 : 54, weight: 700, cls: 'pop' });
      wrapLines(tx(v.cap), nar ? 40 : 60).forEach((l, i) => { g += svgText(CXm, 236 + i * 20, l, { anchor: 'middle', size: 15, fill: 'var(--text2)', cls: 'fade-in' }); });
      if (v.note) g += `<g class="fade-in" style="animation-delay:.8s"><rect x="${CXm - 120}" y="300" width="240" height="26" rx="3" fill="none" stroke="var(--warn)"/>${svgText(CXm, 318, tx(v.note), { anchor: 'middle', size: 12, fill: 'var(--warn)' })}</g>`;
      break;
    }
    case 'chart': {
      const a = logistic(3.9, 0.506127, 40), b = logistic(3.9, 0.506, 40);
      const px = i => 40 + i / 40 * (W - 80), py = x => 310 - x * 200;
      const path = arr => arr.map((x, i) => (i ? 'L' : 'M') + px(i).toFixed(1) + ',' + py(x).toFixed(1)).join(' ');
      g += `<line x1="40" x2="${W - 40}" y1="310" y2="310" stroke="var(--border)"/><path class="draw" d="${path(a)}" fill="none" stroke="var(--accent)" stroke-width="2"/><path class="draw" style="animation-delay:.4s" d="${path(b)}" fill="none" stroke="var(--text2)" stroke-width="2"/>`;
      g += svgText(46, 100, state.lang === 'tr' ? '— 0,506127 ile başlar' : '— starts at 0.506127', { size: 12, fill: 'var(--accent)' }) + svgText(46, 118, state.lang === 'tr' ? '— 0,506 ile başlar (yuvarlanmış)' : '— starts at 0.506 (rounded)', { size: 12, fill: 'var(--text2)' });
      g += svgText(W - 40, 330, state.lang === 'tr' ? 'adım →' : 'step →', { anchor: 'end', size: 11, fill: 'var(--text2)' });
      break;
    }
    case 'flasks': {
      for (let i = 0; i < v.n; i++) { const col = i % 6, row = Math.floor(i / 6); const x = (nar ? 55 : 150) + col * (nar ? 74 : 95), y = (nar ? 70 : 110) + row * 120; const odd = i === v.odd; g += `<g class="pop" style="animation-delay:${i * 0.07}s"><path d="M${x - 10},${y} h20 v22 l22,52 a6,6 0 0 1 -6,8 h-52 a6,6 0 0 1 -6,-8 l22,-52z" fill="${odd ? 'var(--text2)' : 'var(--panel)'}" fill-opacity="${odd ? 0.85 : 1}" stroke="${odd ? 'var(--warn)' : 'var(--accent)'}" stroke-width="${odd ? 3 : 1.5}"/>${svgText(x, y + 100, String(i + 1), { anchor: 'middle', size: 11, fill: 'var(--text2)' })}</g>`; }
      break;
    }
    case 'swarm': {
      const rnd = mulberry32(11); g += `<g class="drift">`;
      for (let i = 0; i < 170; i++) { const ang = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()); const x = CXm + Math.cos(ang) * rr * (CXm - 50), y = 215 + Math.sin(ang) * rr * 85; g += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.2" fill="var(--text2)"/>`; }
      g += `</g>`;
      if (v.turn) g += `<defs><marker id="arr3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--accent)"/></marker></defs><circle class="pop" cx="${CXm + 120 * W / 800}" cy="200" r="7" fill="var(--accent)"/><path class="draw" d="M${W * 0.25},320 C${W * 0.52},330 ${W * 0.7},280 ${W * 0.8},140" fill="none" stroke="var(--accent)" stroke-width="3" marker-end="url(#arr3)"/>` + svgText(CXm + 130 * W / 800, 182, state.lang === 'tr' ? 'tek bir bireyin kıpırtısı' : 'one individual\'s flicker', { size: 12, fill: 'var(--accent)' });
      break;
    }
    case 'wave': {
      g += `<g transform="scale(${W / 800} 1)">`;
      g += `<path class="draw" d="M40,250 C140,230 200,270 300,250 S460,230 560,250 S700,270 760,250" fill="none" stroke="var(--accent)" stroke-width="3"/>`;
      g += `<path class="fade-in" style="animation-delay:.6s" d="M40,280 C160,265 260,295 380,280 S600,265 760,282" fill="none" stroke="var(--text2)" stroke-width="2"/>`;
      g += `<path class="pop" style="animation-delay:.9s" d="M560,330 L660,170 L760,330 Z" fill="var(--panel)" stroke="var(--border)"/>` + svgText(660, 200, state.lang === 'tr' ? 'yüksek yer' : 'high ground', { anchor: 'middle', size: 12, fill: 'var(--text2)' }) + '</g>';
      break;
    }
  }
  const label = `${tx(sc.date)} — ${tx(sc.place)}. ${t('rep')}.`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}" preserveAspectRatio="xMidYMid meet">${g}</svg>`;
}

/* ---------- üst çubuk ---------- */
/* ---------- katalog ---------- */
/* ---------- sahne (orta) ---------- */
function sceneMs() { return 9000; }

function inventoryHTML(c) {
  return `<div class="stage-wrap"><section class="panel"><div class="phead"><h2>${esc(tx(c.title))}</h2></div><div class="pbody col">
    <p class="tag rep" style="align-self:flex-start">${esc(t('invRecord'))}</p>
    <dl class="kv"><dt>${esc(state.lang === 'tr' ? 'Tür' : 'Type')}</dt><dd>${esc(t('t_' + c.type))}</dd>
    <dt>${esc(state.lang === 'tr' ? 'Bölüm' : 'Chapter')}</dt><dd>${c.ch} · ${esc(tx(CHAPTERS[c.ch - 1].title))}</dd>
    <dt>${esc(t('pdfP'))}</dt><dd>${esc(pagesStr(c.pdf))}</dd><dt>${esc(t('printP'))}</dt><dd>${esc(c.print ? tx(c.print) : '—')}</dd>
    <dt>${esc(state.lang === 'tr' ? 'Tarih / dönem' : 'Date / period')}</dt><dd>${esc(tx(c.date) || t('noDate'))}</dd><dt>${esc(state.lang === 'tr' ? 'Yer' : 'Place')}</dt><dd>${esc(tx(c.place))}</dd>
    <dt>${esc(state.lang === 'tr' ? 'Kaynak durumu' : 'Source status')}</dt><dd>${esc(t('st_' + c.status))}</dd></dl>
    <div class="prose">${esc(tx(c.summary))}</div>
    ${c.sensitive ? `<p class="tag conflict" style="align-self:flex-start">${esc(t('sensitive'))}</p>` : ''}
    <div class="inset"><h4 style="margin-top:0">${esc(t('pendingWork'))}</h4><div>${esc(tx(c.pending))}</div></div>
  </div></section></div>`;
}

/* ---------- nedenler görünümü ---------- */
const TAGSHORT = { event: { tr: 'Kaynak', en: 'Source' }, klaas: { tr: 'Klaas', en: 'Klaas' }, assume: { tr: 'Varsayım', en: 'Assumption' }, conflict: { tr: 'Çelişki', en: 'Conflict' } };
/* ---------- alternatif senaryo laboratuvarı ---------- */
function branchSteps(b, bp) {
  if (b.steps && b.steps.length) return b.steps;
  return [{ t: bp.change, d: 'div' }, { t: b.firstEffect, d: 'hyp', aff: true }, { t: b.reconverge ? L(UI.tr.reconv, UI.en.reconv) : L(UI.tr.open, UI.en.open), d: b.reconverge ? 're' : 'open' }];
}
function flowColumn(c, bp, b, label, custom) {
  const shared = c.scenes.slice(0, bp.scene);
  let items = shared.map(s => `<li><span class="ftag">${esc(t('shared'))}</span>${esc(tx(s.date))}: ${esc(trunc(tx(s.observed), 90))}</li>`).join('');
  let first = true;
  branchSteps(b, bp).forEach(st => {
    if (st.d === 'same') { items += `<li><span class="ftag">${esc(state.lang === 'tr' ? 'Tarihsel olarak aynı' : 'Same as history')}</span>${esc(tx(st.t))}</li>`; return; }
    const cls = ['h']; if (first) cls.push('first'); if (st.aff) cls.push('aff');
    items += `<li class="${cls.join(' ')}" data-aff="${esc(t('affected'))}"><span class="ftag">${first ? '◆ ' + esc(t('firstDiv')) + ' · ' : ''}${esc(t('hypLabel'))}</span>${esc(tx(st.t))}</li>`;
    first = false;
  });
  return `<div><h4>${esc(t('hypFlow'))} — ${esc(label)} <span class="tag hyp">- - ${esc(t('hypLabel'))}</span></h4><ul class="flow hyp">${items}</ul></div>`;
}
function branchCard(c, bp, b) {
  const dk = `bn-${c.id}-${bp.id}-${b.id}`, ek = `en-${c.id}-${bp.id}-${b.id}`;
  const notes = state.notes.filter(nt => nt.target && nt.target.type === 'branch' && nt.target.caseId === c.id && nt.target.bpId === bp.id && nt.target.branchId === b.id);
  const li = arr => (arr && arr.length ? `<ul class="tight">${arr.map(x => `<li>${esc(tx(x))}</li>`).join('')}</ul>` : '—');
  return `<div class="card hypc"><h4 style="margin-top:0">${esc(b.id)} · ${esc(tx(b.title))} <span class="tag hyp">${esc(t('hypLabel'))}</span></h4>
    <dl class="kv"><dt>${esc(t('changed'))}</dt><dd>${esc(tx(bp.change))}</dd><dt>${esc(t('constants'))}</dt><dd>${li(b.constants)}</dd>
    <dt>${esc(t('firstEffect'))}</dt><dd>${esc(tx(b.firstEffect))}</dd><dt>${esc(t('amp'))}</dt><dd>${li(b.amp)}</dd><dt>${esc(t('lim'))}</dt><dd>${li(b.lim)}</dd>
    <dt>${esc(t('extra'))}</dt><dd><span class="tag assume">${esc(t('tag_assume'))}</span> ${esc(tx(b.extra))}</dd><dt>${esc(t('whyUnc'))}</dt><dd>${esc(tx(b.why))}</dd>
    <dt>→</dt><dd>${esc(b.reconverge ? t('reconv') : t('open'))}</dd></dl>
    <hr class="sep"><label class="lbl" for="${dk}">${esc(t('noteOnBranch'))}</label><textarea id="${dk}" data-draft="${dk}" data-fk="${dk}" placeholder="${esc(t('notePh'))}">${esc(state.drafts[dk] || '')}</textarea>
    <div class="row" style="margin-top:6px"><button class="btn small" data-action="save-branch-note" data-dk="${dk}" data-bp="${bp.id}" data-b="${b.id}">${esc(t('saveNote'))}</button>
      <button class="btn small" data-action="save-exp" data-bp="${bp.id}" data-b="${b.id}" data-ek="${ek}">${esc(t('saveExp'))}</button></div>
    <label class="lbl" for="${ek}" style="margin-top:6px">${esc(t('myNote'))} (${esc(t('saveExp'))})</label><input type="text" id="${ek}" data-draft="${ek}" data-fk="${ek}" value="${esc(state.drafts[ek] || '')}">
    ${notes.map(nt => noteItemHTML(nt)).join('')}</div>`;
}
function customBranchObj(c) {
  const g = k => (state.drafts['cb-' + k] || '').trim();
  const lines = k => g(k).split('\n').map(s => s.trim()).filter(Boolean).map(s => L(s, s));
  const sceneIdx = clamp(parseInt(state.drafts['cb-scene'] ?? state.sceneIdx, 10) || 0, 0, c.scenes.length - 1);
  if (!g('change')) return null;
  return { bp: { id: 'custom', scene: sceneIdx, change: L(g('change'), g('change')) }, b: { id: '★', title: L(g('title') || g('change'), g('title') || g('change')), constants: lines('const'), firstEffect: L(g('first'), g('first')), amp: lines('amp'), lim: lines('lim'), extra: L(g('extra'), g('extra')), why: L(g('why'), g('why')), reconverge: state.drafts['cb-re'] === '1' } };
}
function toyHTML() {
  const g = (k, d) => state.drafts['toy-' + k] ?? String(d);
  const out = state.toyOut;
  return `<p class="small">${esc(t('toyNote'))}</p><div class="two">
    <div><label class="lbl" for="toy-p">${esc(t('toyRe'))}</label><input type="number" id="toy-p" min="0" max="1" step="0.01" data-draft="toy-p" value="${esc(g('p', 0.15))}"></div>
    <div><label class="lbl" for="toy-s">${esc(t('toySteps'))}</label><input type="number" id="toy-s" min="1" max="100" step="1" data-draft="toy-s" value="${esc(g('s', 12))}"></div>
    <div><label class="lbl" for="toy-r">${esc(t('toyRuns'))}</label><input type="number" id="toy-r" min="1" max="5000" step="1" data-draft="toy-r" value="${esc(g('r', 200))}"></div>
    <div><label class="lbl" for="toy-seed">${esc(t('toySeed'))}</label><input type="number" id="toy-seed" step="1" data-draft="toy-seed" value="${esc(g('seed', 42))}"></div></div>
    <div class="row" style="margin-top:6px"><button class="btn small" data-action="toy-run">${esc(t('toyRun'))}</button><span class="small muted">${esc(t('toySame'))}</span></div>
    ${out ? `<p class="small" id="toy-out"><strong>${esc(t('toyOut', out.re, out.div, out.n))}</strong> <span class="muted">(p=${out.p}, ${t('toySteps')}=${out.s}, seed=${out.seed})</span></p>` : ''}`;
}
function runToy() {
  const p = clamp(parseFloat(state.drafts['toy-p'] ?? 0.15) || 0, 0, 1), s = clamp(parseInt(state.drafts['toy-s'] ?? 12, 10) || 1, 1, 100), n = clamp(parseInt(state.drafts['toy-r'] ?? 200, 10) || 1, 1, 5000), seed = parseInt(state.drafts['toy-seed'] ?? 42, 10) || 0;
  const rnd = mulberry32(seed); let re = 0;
  for (let i = 0; i < n; i++) { for (let k = 0; k < s; k++) { if (rnd() < p) { re++; break; } } }
  state.toyOut = { re, div: n - re, n, p, s, seed };
}

/* ---------- notlar ---------- */
function noteTargetLabel(nt) {
  const tg = nt.target || { type: 'general' };
  if (tg.type === 'general') return t('general');
  const c = byId(tg.caseId); const ct = c ? tx(c.title) : tg.caseId;
  if (tg.type === 'scene') { const s = c && c.scenes.find(x => x.id === tg.sceneId); return `${ct} · ${t('stScene')}: ${s ? tx(s.date) : tg.sceneId}`; }
  if (tg.type === 'branch') return `${ct} · ${t('hypLabel')} ${tg.branchId}`;
  return '';
}
function noteItemHTML(nt) {
  const editing = state.editNote === nt.id; const dk = 'edit-' + nt.id;
  const inCtx = state.chat.noteCtx.includes(nt.id);
  return `<div class="note" style="margin-top:6px"><div class="small muted">${esc(t('attachedTo'))}: ${esc(noteTargetLabel(nt))} · ${esc(new Date(nt.updated || nt.created).toLocaleString(state.lang))}</div>
    ${editing ? `<textarea data-draft="${dk}" data-fk="${dk}">${esc(state.drafts[dk] ?? nt.text)}</textarea><div class="row" style="margin-top:4px"><button class="btn small" data-action="note-save-edit" data-id="${nt.id}">${esc(t('save'))}</button><button class="btn small" data-action="note-cancel">${esc(t('cancel'))}</button></div>`
      : `<div class="prose">${esc(nt.text)}</div><div class="row" style="margin-top:4px"><button class="btn small" data-action="note-edit" data-id="${nt.id}">${esc(t('edit'))}</button><button class="btn small" data-action="note-del" data-id="${nt.id}">${esc(state.armedDelete === nt.id ? t('delConfirm') : t('del'))}</button><button class="btn small" data-action="note-ctx" data-id="${nt.id}" aria-pressed="${inCtx}">${esc(inCtx ? t('inCtx') : t('addToCtx'))}</button></div>`}</div>`;
}
function notesViewHTML() {
  const q = (state.drafts['nq'] || '').toLocaleLowerCase(state.lang);
  const list = state.notes.filter(n => !q || n.text.toLocaleLowerCase(state.lang).includes(q) || noteTargetLabel(n).toLocaleLowerCase(state.lang).includes(q)).sort((a, b) => (b.updated || b.created) - (a.updated || a.created));
  return `<section class="panel"><div class="phead"><h2>${esc(t('notesTitle'))}</h2><span class="spacer"></span><button class="btn small" data-action="export-notes" ${state.notes.length ? '' : 'disabled'}>${esc(t('exportJson'))}</button></div>
    <div class="pbody col"><div class="inset"><label class="lbl" for="gn">${esc(t('newNote'))}</label><textarea id="gn" data-draft="gnote" data-fk="gnote" placeholder="${esc(t('notePh'))}">${esc(state.drafts['gnote'] || '')}</textarea><div class="row" style="margin-top:6px"><button class="btn small" data-action="save-general-note">${esc(t('save'))}</button></div></div>
    <input type="search" data-draft="nq" data-fk="nq" value="${esc(state.drafts['nq'] || '')}" placeholder="${esc(t('searchNotes'))}" aria-label="${esc(t('searchNotes'))}">
    ${list.length ? list.map(noteItemHTML).join('') : `<p class="muted">${esc(t('noNotes'))}</p>`}</div></section>`;
}
function addNote(text, target, draftKey) {
  if (!text.trim()) { toast(t('emptyField')); return false; }
  const nt = { id: uid(), text, created: Date.now(), updated: Date.now(), target };
  state.notes.push(nt);
  if (persist('notes', state.notes)) { if (draftKey) delete state.drafts[draftKey]; toast(t('saved'), true); return true; }
  state.notes = state.notes.filter(x => x.id !== nt.id); return false; /* metin taslakta korunur */
}

/* ---------- kaynak kartı ---------- */
/* ---------- asistan ---------- */
function ctxItems() {
  const items = []; const off = state.chat.off;
  if (state.view === 'atlas') {
    const c = cur(); if (c && !off['case:' + c.id]) items.push({ key: 'case:' + c.id, label: t('ctxCase') + ': ' + tx(c.title) });
    const sc = curScene(); if (sc && !off['scene:' + c.id + sc.id]) items.push({ key: 'scene:' + c.id + sc.id, label: t('ctxScene') + ': ' + tx(sc.date) });
    if (c && state.stageTab === 'alt' && c.branchPoints && c.branchPoints.length) { const bp = c.branchPoints.find(x => x.id === state.bpId) || c.branchPoints[0]; if (!off['bp:' + bp.id + c.id]) items.push({ key: 'bp:' + bp.id + c.id, label: t('ctxScenario') + ': ' + trunc(tx(bp.q), 60) }); }
    if (c && state.edgeId && c.causes && !off['edge:' + c.id + state.edgeId]) { const e = c.causes.edges.find(x => x.id === state.edgeId); if (e) items.push({ key: 'edge:' + c.id + state.edgeId, label: t('ctxEdge') + ': ' + tx(c.causes.nodes.find(n => n.id === e.a).n) + ' → ' + tx(c.causes.nodes.find(n => n.id === e.b).n) }); }
  }
  state.chat.noteCtx.forEach(id => { const n = state.notes.find(x => x.id === id); if (n) items.push({ key: 'note:' + id, label: t('ctxNote') + ': ' + trunc(n.text, 40) }); });
  if (state.view === 'practice' && state.chat.mode === 'social' && !off['practice']) items.push({ key: 'practice', label: t('ctxPractice') });
  return items;
}
function outboundPayload(question) {
  const items = ctxItems().map(i => i.key); const p = { mode: state.chat.mode, lang: state.lang, question: question || '', context: {} };
  const c = cur(); const sc = curScene();
  if (items.some(k => k.startsWith('case:'))) p.context.case = { id: c.id, title: tx(c.title), chapter: c.ch, pdfPages: pagesStr(c.pdf) };
  if (sc && items.some(k => k.startsWith('scene:'))) p.context.scene = { id: sc.id, date: tx(sc.date), place: tx(sc.place), summary: tx(sc.observed) };
  if (items.some(k => k.startsWith('edge:'))) { const e = c.causes.edges.find(x => x.id === state.edgeId); p.context.link = { id: e.id, tag: e.tag, basis: tx(e.why) }; }
  if (items.some(k => k.startsWith('bp:'))) { const bp = c.branchPoints.find(x => x.id === state.bpId) || c.branchPoints[0]; p.context.scenario = { question: tx(bp.q), hypothetical: true }; }
  const notes = state.chat.noteCtx.map(id => state.notes.find(x => x.id === id)).filter(Boolean).map(n => n.text); if (notes.length) p.context.notes = notes;
  p.note = 'PDF içeriği gönderilmez / no PDF text is sent';
  return p;
}
function assistantHTML() {
  const items = ctxItems();
  const modes = ['case', 'edge', 'branch', 'social'];
  const msgs = state.chat.msgs.length ? state.chat.msgs : [{ role: 'bot', segs: [{ text: t('demoIntro') }], sugg: suggestions() }];
  return `<div class="col" style="min-height:100%">
    <div class="row"><label class="grow"><span class="lbl">${esc(t('chatMode'))}</span><select data-action="chat-mode">${modes.map(m => `<option value="${m}" ${state.chat.mode === m ? 'selected' : ''}>${esc(t('m_' + m))}</option>`).join('')}</select></label>
      <label class="grow"><span class="lbl">${esc(t('provider'))}</span><select data-action="chat-provider"><option value="local" ${state.chat.provider === 'local' ? 'selected' : ''}>${esc(t('p_local'))}</option><option value="remote" ${state.chat.provider === 'remote' ? 'selected' : ''}>${esc(t('p_remote'))}</option></select></label></div>
    <div class="msgs" aria-live="polite">${msgs.map(m => m.role === 'user' ? `<div class="msg user">${esc(m.text)}</div>` : `<div class="msg bot">${m.segs.map(s => `<span class="seg-line">${s.tag ? `<span class="tag ${s.tag}">${esc(t('tag_' + s.tag))}</span> ` : ''}${esc(s.text)}${s.ref ? ` <span class="small muted">(${esc(s.ref)})</span>` : ''}</span>`).join('')}${m.sugg && m.sugg.length ? `<div class="row" style="margin-top:6px">${m.sugg.map(q => `<button class="btn small" data-action="ask" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>` : ''}${m.action ? `<div class="row" style="margin-top:6px"><button class="btn small" data-action="${m.action.act}">${esc(m.action.label)}</button></div>` : ''}</div>`).join('')}</div>
  </div>`;
}
function composerHTML() {
  const items = ctxItems();
  return `<div class="composer">
    <div class="small muted">${esc(t('ctxTitle'))}</div>
    <div class="ctx-chips">${items.length ? items.map(i => `<span class="chip"><span title="${esc(i.label)}">${esc(i.label)}</span><button data-action="ctx-off" data-key="${esc(i.key)}" aria-label="${esc(t('remove') + ': ' + i.label)}">✕</button></span>`).join('') : '<span class="small muted">—</span>'}${Object.keys(state.chat.off).length ? `<button class="btn small" data-action="ctx-reset">↺ ${esc(state.lang === 'tr' ? 'Çıkarılanları geri ekle' : 'Restore removed items')}</button>` : ''}</div>
    ${state.chat.provider === 'remote' ? `<details open><summary class="small">${esc(t('outbound'))}</summary><pre class="outbound inset">${esc(JSON.stringify(outboundPayload(state.drafts['chat'] || ''), null, 2))}</pre></details>` : ''}
    <textarea data-draft="chat" data-fk="chat" placeholder="${esc(t('chatPh'))}" aria-label="${esc(t('chatPh'))}" style="min-height:52px">${esc(state.drafts['chat'] || '')}</textarea>
    <div class="row"><button class="btn on" data-action="send">${esc(t('send'))}</button><span class="small muted">${esc(state.chat.provider === 'local' ? (state.lang === 'tr' ? 'Yerel demo: hiçbir şey dışarı gönderilmez.' : 'Local demo: nothing is sent out.') : '')}</span></div></div>`;
}
function suggestions() {
  const tr = state.lang === 'tr';
  if (state.view === 'practice' || state.chat.mode === 'social') return tr ? ['Bir açılış cümlesi önerir misin?', 'Kısa cevap gelirse ne yapabilirim?', 'Sohbeti nazikçe nasıl bitiririm?'] : ['Can you suggest an opening line?', 'What can I do after a short reply?', 'How do I end the conversation politely?'];
  if (state.chat.mode === 'edge') return tr ? ['Seçili bağlantının dayanağı ne?', 'Hangi bağlantılar yorum?'] : ['What is the basis of the selected link?', 'Which links are interpretations?'];
  if (state.chat.mode === 'branch') return tr ? ['Bu ziyaret olmasaydı ne olurdu?', 'Dalları karşılaştır'] : ['What if this visit had not happened?', 'Compare the branches'];
  return tr ? ['Bu sahne ne zaman ve nerede?', 'O sırada ne biliyorlardı?', 'Bu sahnenin kaynağı ne?', 'Kaynaklar nerede çelişiyor?'] : ['When and where is this scene?', 'What did they know at the time?', 'What is the source for this scene?', 'Where do the sources conflict?'];
}

/* Sağlayıcılar: yerel demo ve sunucu (yer tutucu). Gerçek AI bağlantısı RemoteProvider.send içinde, sunucu üzerinden kurulacak. */
const LocalProvider = { send(q) { return Promise.resolve(localReply(q)); } };
const RemoteProvider = {
  endpoint: null, /* PLATFORM: ör. '/api/atlas-chat' — anahtar yalnızca sunucuda */
  send(q) { return Promise.resolve({ segs: [{ text: t('remoteOff') }], sugg: [] }); }
};
function bookRef(c, sc) { return `${BOOK.author}, Fluke · ${t('pdfP')} ${sc ? scenePdf(sc) : pagesStr(c.pdf)}`; }
function localReply(q) {
  const tr = state.lang === 'tr'; const ql = q.toLocaleLowerCase(state.lang);
  const has = re => re.test(ql);
  const c = cur(); const sc = curScene(); const mode = state.chat.mode; const ctx = ctxItems().map(i => i.key);
  const useCase = ctx.some(k => k.startsWith('case:')); const useScene = ctx.some(k => k.startsWith('scene:'));
  const segs = []; let sugg = []; let action = null;
  const caseOk = state.view === 'atlas' && useCase && c;
  /* sosyal prova */
  if (has(/tanış|sohbet|açılış|kapanış|ipucu|reddet|ayrıl|opening|conversation|approach|hint|leave|end the/) || (mode === 'social' && has(/nasıl|ne yap|ne de|mi\b|mı\b|mu\b|mü\b|how|what|should|can i/))) {
    if (has(/kısa|short/)) segs.push({ text: tr ? 'Kısa bir cevabın nedenini bilemeyiz: yorgun, meşgul ya da sadece sessiz biri olabilir. Bir açık soru daha deneyebilir ya da "Tanıştığıma memnun oldum" diyerek nazikçe ayrılabilirsin. İkisi de tamamlanmış bir pratik sayılır.' : 'We can\'t know why a reply is short: the person may be tired, busy or just quiet. You can try one more open question or leave politely with "Nice to meet you." Both count as completed practice.' });
    else if (has(/bitir|kapan|ayrıl|end|leave|close/)) segs.push({ text: tr ? 'Kısa ve sıcak bir kapanış yeter: "Tanıştığıma memnun oldum, iyi akşamlar." Açıklama ya da ısrar gerekmez; karşı taraf gitmek istediğini söylediyse bu kapanış en doğru adımdır.' : 'A short, warm close is enough: "Nice to meet you, have a good evening." No explanation or persistence needed; if the other person said they want to go, this is the right step.' });
    else segs.push({ text: tr ? 'Ortamdaki somut bir ayrıntıdan başlayan kısa bir selam ve açık uçlu bir soru iyi bir başlangıçtır. Kitap etkinliğinde örneğin: "Merhaba, panelde en çok hangi fikir aklında kaldı?" Sonra cevabı dinleyip ondan bir takip sorusu çıkarabilirsin.' : 'A short hello tied to something concrete in the setting plus an open question is a good start. At the book event, for example: "Hi, which idea from the panel stayed with you most?" Then listen and build a follow-up from the answer.' });
    segs.push({ text: tr ? 'Not: Pratik kayıtların bu sohbete kendiliğinden eklenmez.' : 'Note: your practice records are never added to this chat automatically.' });
    return { segs, sugg: suggestions() };
  }
  if (has(/kapsam|kaç vaka|kaç olay|coverage|how many/)) { const cv = coverage(); segs.push({ text: tr ? `Taranan bölüm: ${cv.chapters}/${cv.chaptersTotal}. Benzersiz vaka: ${cv.unique} (tarihsel ve doğa/bilim olayı: ${cv.hist}). Oynatılabilir: ${cv.playable}. Kaynak kontrolü bekleyen: ${cv.pending}. Kaynak çelişkisi işaretli: ${cv.conflict}.` : `Chapters scanned: ${cv.chapters}/${cv.chaptersTotal}. Unique cases: ${cv.unique} (historical and natural/science events: ${cv.hist}). Playable: ${cv.playable}. Awaiting source check: ${cv.pending}. Flagged conflicts: ${cv.conflict}.` }); return { segs, sugg: [] }; }
  if (!caseOk) { segs.push({ text: tr ? 'Bağlamda seçili bir vaka yok. Atlas görünümünde bir vaka açın ya da çıkardığınız vaka bağlamını yeniden ekleyin.' : 'No case is in context. Open a case in the Atlas view or re-add the case context you removed.' }); return { segs, sugg: [] }; }
  /* bağlantı dayanağı */
  if (has(/dayanak|bağlantı|bağ\b|ok\b|basis|link|arrow|yorum mu|interpretation/) || (mode === 'edge' && has(/neden|niçin|why|kanıt|evidence|nasıl bağl|how .*connect|dayan/))) {
    const e = c.causes && c.causes.edges.find(x => x.id === state.edgeId && ctx.some(k => k.startsWith('edge:')));
    if (!e) {
      segs.push({ text: tr ? 'Seçili bir bağlantı yok. "Nedenler" sekmesinde bir oka tıklayın. Bu vakadaki bağlantılar:' : 'No link is selected. Click an arrow in the "Causes" tab. Links in this case:' });
      (c.causes ? c.causes.edges : []).forEach(x => segs.push({ tag: x.tag, text: `${tx(c.causes.nodes.find(n => n.id === x.a).n)} → ${tx(c.causes.nodes.find(n => n.id === x.b).n)}` }));
      return { segs, sugg: [] };
    }
    const A = c.causes.nodes.find(n => n.id === e.a), B = c.causes.nodes.find(n => n.id === e.b);
    segs.push({ text: `${tx(A.n)} → ${tx(B.n)}` });
    segs.push({ tag: e.tag, text: tx(e.why), ref: e.s.map(srcTitle).map(s => trunc(s, 50)).join(' · ') });
    const sceneIdx = [A.scene, B.scene].filter(x => typeof x === 'number');
    const evs = [...new Set(sceneIdx)].flatMap(i => c.scenes[i].claims.filter(cl => cl.tag === 'event').map(cl => ({ cl, s: c.scenes[i] })));
    evs.slice(0, 3).forEach(({ cl, s }) => segs.push({ tag: 'event', text: tx(cl.t), ref: bookRef(c, s) }));
    const related = c.causes.edges.filter(x => x.b === e.b && x.id !== e.id);
    related.forEach(x => segs.push({ tag: x.tag, text: (tr ? 'Aynı sonuca giden başka bağ: ' : 'Another link to the same outcome: ') + tx(c.causes.nodes.find(n => n.id === x.a).n) + ' — ' + trunc(tx(x.why), 160) }));
    if (e.tag === 'klaas' || e.tag === 'assume') segs.push({ tag: 'assume', text: tr ? 'Bu bağın tutması için gereken varsayım: kaynakta yazan olaylar arasındaki ilişkinin yorumlandığı gibi işlemiş olması. Bir kişinin özel motivasyonunu kesin bilemeyiz.' : 'For this link to hold we must assume the relation between the recorded events worked as interpreted. We cannot know a person\'s private motive for certain.' });
    segs.push({ text: t('timeNote') });
    return { segs, sugg: [] };
  }
  /* varsayımsal dal */
  if (has(/olsaydı|olmasaydı|olmazsa|what if|alternatif|alternative|dal\b|dalları|branch|counterfactual|karşılaştır|compare/) || (mode === 'branch' && has(/olsa|ne olur|if\b|would/))) {
    const bps = c.branchPoints || [];
    const userChange = q.replace(/[?？]/g, '').trim();
    if (bps.length) {
      const bp = bps.find(x => x.id === state.bpId) || bps[0];
      segs.push({ text: (tr ? 'Bu vakada hazır dönüm noktası: ' : 'Ready turning point in this case: ') + tx(bp.q) });
      bp.branches.forEach(b => segs.push({ tag: 'assume', text: `${b.id} · ${tx(b.title)} — ${tx(b.extra)}` }));
    }
    segs.push({ text: tr ? 'İsterseniz yazdığınız koşulu "Kendi dalını kur" formuna taslak olarak aktarabilirim. Taslaktaki her etki varsayımdır; kaynaktan türetilmez.' : 'I can drop the condition you wrote into the "Build your own branch" form as a draft. Every effect in the draft is an assumption, not derived from sources.' });
    state._lastBranchQ = userChange;
    action = { act: 'cb-from-chat', label: tr ? 'Taslağı forma aktar' : 'Send draft to the form' };
    return { segs, sugg: [], action };
  }
  if (has(/çeliş|tartışmalı|conflict|disput|contradict/)) {
    const cl = c.scenes.flatMap(s => s.claims.filter(x => x.tag === 'conflict').map(x => ({ x, s })));
    if (!cl.length) segs.push({ text: tr ? 'Bu vakada işaretli bir kaynak çelişkisi yok.' : 'No flagged source conflict in this case.' });
    cl.forEach(({ x, s }) => segs.push({ tag: 'conflict', text: `${tx(s.date)}: ${tx(x.t)}`, ref: x.s.map(srcTitle).map(v => trunc(v, 40)).join(' · ') }));
    return { segs, sugg: [] };
  }
  if (!useScene && has(/sahne|scene/)) { segs.push({ text: tr ? 'Sahne bağlamı çıkarıldı; yalnızca vaka düzeyinde yanıt verebilirim.' : 'Scene context was removed; I can only answer at case level.' }); }
  const s = useScene ? sc : null;
  if (has(/kaynak|sayfa|referans|source|page|cite|nereden/)) {
    if (s) { segs.push({ text: bookRef(c, s) }); [...new Set(s.refs.map(r => r.s))].filter(x => x !== 'book').forEach(id => segs.push({ text: `${SOURCES[id].title} — ${t('src_' + SOURCES[id].status)}` })); }
    else segs.push({ text: `${BOOK.author}, Fluke · ${t('pdfP')} ${pagesStr(c.pdf)} · ${c.print ? tx(c.print) : ''}` });
    return { segs, sugg: [] };
  }
  if (has(/o sırada|ne biliyor|biliniyor mu|at the time|knew|known then/) && s) { segs.push({ tag: 'event', text: tx(s.then), ref: bookRef(c, s) }); return { segs, sugg: [] }; }
  if (has(/bugün ne biliyor|bugün bilinen|bugün neyi|şimdi ne biliyor|sonradan ne|today we know|we know today|know now|known now|hindsight/) && s) { segs.push({ text: tx(s.now), ref: bookRef(c, s) }); s.claims.filter(x => x.tag !== 'event').forEach(x => segs.push({ tag: x.tag, text: tx(x.t) })); return { segs, sugg: [] }; }
  if (has(/ne zaman|tarih|hangi yıl|when|date|year/) || has(/nerede|hangi yer|where|place/)) {
    if (s) segs.push({ tag: 'event', text: `${tx(s.date)} — ${tx(s.place)}`, ref: bookRef(c, s) }); else segs.push({ text: `${tx(c.date)} — ${tx(c.place)}` });
    if (s) { const conf = s.claims.find(x => x.tag === 'conflict'); if (conf) segs.push({ tag: 'conflict', text: tx(conf.t) }); }
    return { segs, sugg: [] };
  }
  if (has(/\bkim|kimler|who/)) { segs.push({ text: (s && s.actors.length ? s.actors : c.people).join(', ') || '—', ref: s ? bookRef(c, s) : '' }); return { segs, sugg: [] }; }
  if (has(/neden|niçin|niye|why|motiv|güdü/)) {
    segs.push({ text: tr ? 'Neden sorularında kaynaklı olaylarla yorumları ayırıyorum:' : 'For why-questions I separate sourced events from interpretations:' });
    const pool = s ? s.claims : c.scenes.flatMap(x => x.claims);
    pool.slice(0, 5).forEach(x => segs.push({ tag: x.tag, text: tx(x.t) }));
    segs.push({ text: tr ? 'Kişilerin özel motivasyonlarını kesin bilemeyiz; "Nedenler" sekmesindeki oklar her bağın dayanağını gösterir.' : 'We cannot know people\'s private motives for certain; the arrows in the "Causes" tab show each link\'s basis.' });
    return { segs, sugg: [] };
  }
  if (has(/özet|anlat|nedir|ne oldu|summary|tell|what happened|explain/)) { segs.push({ text: tx(c.summary), ref: `${t('pdfP')} ${pagesStr(c.pdf)}` }); if (s) segs.push({ text: tx(s.observed), ref: bookRef(c, s) }); return { segs, sugg: [] }; }
  /* varlık araması */
  const words = ql.split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 3);
  const aboutQ = has(/kimdir|nedir|hakkında|anlat|kim\b|who is|who was|what is|what was|about|tell me/);
  const hit = aboutQ && CASES.find(x => words.some(w => [tx(x.title), (x.people || []).join(' '), tx(x.place)].join(' ').toLocaleLowerCase(state.lang).includes(w)));
  if (hit) { segs.push({ text: `${tx(hit.title)} — ${tx(hit.summary)}`, ref: `${t('chShort')} ${hit.ch}, ${t('pdfP')} ${pagesStr(hit.pdf)}` }); action = isPlayable(hit) ? null : null; return { segs, sugg: [] }; }
  segs.push({ text: tr ? 'Yerel demo bu soruyu eşleştiremedi. Kaynaklar da bu soruyu doğrudan çözmüyor olabilir. Desteklenen soru türleri: tarih ve yer, o sırada bilinenler, bugün bilinenler, kaynak ve sayfa, kaynak çelişkileri, seçili bağlantının dayanağı, "… olsaydı?" dalları, kapsam.' : 'The local demo could not match this question, and the sources may not settle it directly. Supported: date and place, what was known then, what we know now, source and page, source conflicts, the selected link\'s basis, "what if…?" branches, coverage.' });
  return { segs, sugg: suggestions() };
}
function sendChat(q) {
  q = (q || '').trim(); if (!q) return;
  state.chat.msgs.push({ role: 'user', text: q });
  const prov = state.chat.provider === 'remote' ? RemoteProvider : LocalProvider;
  prov.send(q).then(r => { state.chat.msgs.push({ role: 'bot', ...r }); delete state.drafts['chat']; render(); const m = $('.right .pbody'); if (m) m.scrollTop = m.scrollHeight; });
}

/* ---------- sağ panel ---------- */
function rightHTML() {
  const showSource = state.view === 'atlas';
  const tab = showSource ? state.rightTab : 'assistant';
  return `<aside class="panel side right ${state.drawer === 'right' ? 'open' : ''}" id="right">
    <div class="tabs" role="tablist">${showSource ? `<button class="tab" role="tab" aria-selected="${tab === 'source'}" data-action="right-tab" data-v="source">${esc(t('sources'))}</button>` : ''}<button class="tab" role="tab" aria-selected="${tab === 'assistant'}" data-action="right-tab" data-v="assistant">${esc(t('assistant'))}</button><span class="spacer"></span><button class="btn small mob-close" data-action="drawer" data-v="" aria-label="${esc(t('close'))}">✕</button></div>
    <div class="pbody">${tab === 'source' ? sourceCardHTML() : assistantHTML()}</div>
    ${tab === 'assistant' ? composerHTML() : ''}</aside>`;
}

/* ---------- kavram laboratuvarı ---------- */
const PATH_TREE = {
  q: L('Bir vadiye ilk yerleşim kuruluyor. İlk yol nereden açılsın?', 'A first settlement is founded in a valley. Where should the first road go?'),
  opts: [
    { id: 'A', n: L('Tepe yolu', 'Hill road'), next: ['m1', 'm2'] }, { id: 'B', n: L('Nehir yolu', 'River road'), next: ['m2', 'm3'] }, { id: 'C', n: L('Orman yolu', 'Forest road'), next: ['m1', 'm4'] }],
  l2q: L('Pazar nereye kurulsun?', 'Where should the market go?'),
  l2: { m1: L('Kalenin önü', 'In front of the fort'), m2: L('Köprü başı', 'At the bridgehead'), m3: L('İskele', 'At the quay'), m4: L('Kereste ambarı', 'By the timber yard') },
  l3q: L('Yüz yıl sonra kent merkezi nerede?', 'A century later, where is the city centre?'),
  l3: { m1: [L('Surlu eski kent', 'Walled old town'), L('Tepe kilisesi meydanı', 'Hilltop church square')], m2: [L('Köprü çarşısı', 'Bridge bazaar'), L('İki yaka kenti', 'Two-bank city')], m3: [L('Liman kenti', 'Port city'), L('Balıkçı mahallesi', 'Fishing quarter')], m4: [L('Bıçkıhane kasabası', 'Sawmill town'), L('Demiryolu durağı', 'Railway stop')] }
};
function conceptsHTML() {
  const tabs = [['sens', 'c_sens'], ['path', 'c_path'], ['hind', 'c_hind']];
  const tab = state.concept.tab; let body = '';
  if (tab === 'sens') {
    const s = state.concept.sens || resetSens();
    const n = s.a.length - 1; const px = i => 50 + i / 60 * 680, py = x => 210 - x * 180;
    const path = arr => arr.map((x, i) => (i ? 'L' : 'M') + px(i).toFixed(1) + ',' + py(x).toFixed(1)).join(' ');
    const diff = s.a.map((x, i) => Math.abs(x - s.b[i]));
    const dpy = d => 210 - (Math.log10(Math.max(d, 1e-12)) + 12) / 12 * 180;
    const dpath = diff.map((d, i) => (i ? 'L' : 'M') + px(i).toFixed(1) + ',' + dpy(d).toFixed(1)).join(' ');
    body = `<div class="col">
      <div class="inset prose"><strong>${esc(state.lang === 'tr' ? 'Kural (lojistik harita)' : 'Rule (logistic map)')}:</strong>
        <math display="block" aria-label="x n artı bir eşittir r çarpı x n çarpı bir eksi x n"><semantics><mrow><msub><mi>x</mi><mrow><mi>n</mi><mo>+</mo><mn>1</mn></mrow></msub><mo>=</mo><mi>r</mi><mo>⁢</mo><msub><mi>x</mi><mi>n</mi></msub><mo>⁢</mo><mo stretchy="false">(</mo><mn>1</mn><mo>−</mo><msub><mi>x</mi><mi>n</mi></msub><mo stretchy="false">)</mo></mrow><annotation encoding="application/x-tex">x_{n+1} = r\\,x_n(1-x_n)</annotation></semantics></math>
        ${esc(state.lang === 'tr' ? 'İki sistem aynı kuralla çalışır; yalnızca başlangıç değerleri δ kadar farklıdır.' : 'Two systems run the same rule; only their starting values differ by δ.')}</div>
      <div class="two"><div><label class="lbl" for="sr">r = ${s.r}</label><input type="range" id="sr" min="2.5" max="4" step="0.01" value="${s.r}" data-action="sens-r"></div>
        <div class="row"><label class="grow"><span class="lbl">x₀</span><input type="number" step="0.001" min="0" max="1" value="${s.x0}" data-action="sens-x0"></label><label class="grow"><span class="lbl">δ</span><input type="number" step="any" value="${s.d}" data-action="sens-d"></label></div></div>
      <div class="row"><button class="btn small" data-action="sens-step">${esc(t('step'))}</button><button class="btn small" data-action="sens-run">${esc(state.concept.sensRun ? t('stop') : t('run'))}</button><button class="btn small" data-action="sens-reset">${esc(t('reset'))}</button><span class="small muted">n = ${n} · A: ${s.a[n].toFixed(6)} · B: ${s.b[n].toFixed(6)} · |A−B| = ${diff[n].toExponential(2)}</span></div>
      <div class="chart-box"><svg viewBox="0 0 760 230" role="img" aria-label="${esc(state.lang === 'tr' ? 'İki sistemin değerleri adım adım' : 'Both systems step by step')}"><line x1="50" x2="730" y1="210" y2="210" stroke="var(--border)"/><line x1="50" x2="50" y1="30" y2="210" stroke="var(--border)"/><path d="${path(s.a)}" fill="none" stroke="var(--accent)" stroke-width="2"/><path d="${path(s.b)}" fill="none" stroke="var(--text2)" stroke-width="1.5"/>${s.a.map((x, i) => `<circle cx="${px(i).toFixed(1)}" cy="${py(x).toFixed(1)}" r="3" fill="var(--accent)"/>`).join('')}${s.b.map((x, i) => `<rect x="${(px(i) - 2.5).toFixed(1)}" y="${(py(x) - 2.5).toFixed(1)}" width="5" height="5" fill="var(--text2)"/>`).join('')}<circle cx="60" cy="20" r="4" fill="var(--accent)"/>${svgText(70, 24, 'A (x₀)', { size: 12, fill: 'var(--text)' })}<rect x="136" y="16" width="7" height="7" fill="var(--text2)"/>${svgText(150, 24, 'B (x₀+δ)', { size: 12, fill: 'var(--text)' })}</svg></div>
      <div class="chart-box"><svg viewBox="0 0 760 230" role="img" aria-label="|A−B| log"><line x1="50" x2="730" y1="210" y2="210" stroke="var(--border)"/><path d="${dpath}" fill="none" stroke="var(--warn)" stroke-width="2"/>${svgText(56, 24, (state.lang === 'tr' ? 'Fark |A−B| (logaritmik ölçek, 10⁻¹² … 1)' : 'Difference |A−B| (log scale, 10⁻¹² … 1)'), { size: 12, fill: 'var(--text2)' })}</svg></div>
      <div class="inset"><h4 style="margin-top:0">${esc(t('mechVsHist'))}</h4><p class="small prose" style="margin:0">${esc(state.lang === 'tr' ? 'Bu deney yalnızca bir mekanizmayı gösterir: basit, belirlenimci bir kural bile küçük farkları büyütebilir. Tarihsel bir olayın bu kurala uyduğunu ya da aynı biçimde ayrıştığını göstermez; Lorenz vakasındaki yuvarlama hikâyesi kitapta anlatılan tarihsel bir olaydır, bu grafik ise temsilîdir.' : 'This experiment shows a mechanism only: even a simple deterministic rule can amplify tiny differences. It does not show that any historical event follows this rule or diverges this way; the rounding story in the Lorenz case is a historical event in the book, while this chart is representative.')}</p></div>
      <button class="btn small" data-action="open-case" data-id="lorenz-chaos" style="align-self:flex-start">${esc(t('backToCase'))}: ${esc(tx(byId('lorenz-chaos').title))}</button></div>`;
  } else if (tab === 'path') {
    const picks = state.concept.path; const T = PATH_TREE;
    const p1 = picks[0], p2 = picks[1], p3 = picks[2];
    const o1 = T.opts.find(o => o.id === p1);
    const avail2 = o1 ? o1.next : []; const avail3 = p2 ? T.l3[p2] : [];
    const stopped = state.concept.pathStopped;
    const choiceBtns = (list, lvl) => list.map(x => `<button class="btn small" data-action="path-pick" data-lvl="${lvl}" data-v="${x.v}" ${stopped ? 'disabled' : ''}>${esc(x.n)}</button>`).join('');
    let svg = ''; const allM = Object.keys(T.l2);
    T.opts.forEach((o, i) => { const x = 130 + i * 250, y = 40; const on = p1 === o.id, closed = p1 && !on; svg += `<rect x="${x - 70}" y="${y}" width="140" height="30" rx="4" fill="${on ? 'var(--accent)' : 'var(--panel)'}" stroke="var(--border)" opacity="${closed ? 0.35 : 1}"/>${svgText(x, y + 20, tx(o.n), { anchor: 'middle', size: 12, fill: on ? 'var(--accent-ink)' : 'var(--text)' })}`; o.next.forEach(m => { const j = allM.indexOf(m); const x2 = 95 + j * 190; svg += `<line x1="${x}" y1="${y + 30}" x2="${x2}" y2="140" stroke="${on ? 'var(--accent)' : 'var(--border)'}" stroke-width="${on ? 2.5 : 1}" opacity="${closed ? 0.3 : 1}"/>`; }); });
    allM.forEach((m, j) => { const x = 95 + j * 190, y = 140; const open = !p1 || avail2.includes(m); const on = p2 === m; svg += `<rect x="${x - 75}" y="${y}" width="150" height="30" rx="4" fill="${on ? 'var(--accent)' : 'var(--panel)'}" stroke="var(--border)" opacity="${open ? 1 : 0.3}"/>${svgText(x, y + 20, tx(T.l2[m]), { anchor: 'middle', size: 12, fill: on ? 'var(--accent-ink)' : 'var(--text)' })}${!open ? svgText(x, y + 46, state.lang === 'tr' ? 'kapandı' : 'closed', { anchor: 'middle', size: 10, fill: 'var(--text2)' }) : ''}`; T.l3[m].forEach((e, k) => { const x3 = x - 45 + k * 90; const on3 = on && p3 === String(k); svg += `<line x1="${x}" y1="${y + 30}" x2="${x3}" y2="240" stroke="${on ? 'var(--accent)' : 'var(--border)'}" opacity="${open ? (on || !p2 ? 1 : 0.3) : 0.2}"/><rect x="${x3 - 44}" y="240" width="88" height="40" rx="4" fill="${on3 ? 'var(--accent)' : 'var(--inset)'}" stroke="var(--border)" opacity="${open && (on || !p2) ? 1 : 0.25}"/>${wrapLines(tx(e), 14).slice(0, 2).map((l, q) => svgText(x3, 256 + q * 13, l, { anchor: 'middle', size: 10, fill: on3 ? 'var(--accent-ink)' : 'var(--text)' })).join('')}`; }); });
    let prompt = '';
    if (!p1) prompt = `<p><strong>${esc(tx(T.q))}</strong></p><div class="row">${choiceBtns(T.opts.map(o => ({ v: o.id, n: tx(o.n) })), 0)}</div>`;
    else if (!p2) prompt = `<p><strong>${esc(tx(T.l2q))}</strong></p><div class="row">${choiceBtns(avail2.map(m => ({ v: m, n: tx(T.l2[m]) })), 1)}</div>`;
    else if (!p3) prompt = `<p><strong>${esc(tx(T.l3q))}</strong></p><div class="row">${choiceBtns(avail3.map((e, k) => ({ v: String(k), n: tx(e) })), 2)}</div>`;
    else prompt = `<p><strong>${esc(state.lang === 'tr' ? 'Sonuç' : 'Result')}:</strong> ${esc(tx(o1.n))} → ${esc(tx(T.l2[p2]))} → ${esc(tx(T.l3[p2][+p3]))}. ${esc(state.lang === 'tr' ? `Başlangıçtaki 12 olası merkezin ${12 - 4} tanesi ilk seçimle kapandı.` : `The first choice closed ${12 - 4} of the 12 possible centres.`)}</p>`;
    body = `<div class="col"><div class="inset small prose">${esc(state.lang === 'tr' ? 'Erken bir seçim, sonraki seçenekleri açar ya da kapatır. Ağaçta kapanan yollar soluklaşır. Başa dönüp başka bir erken seçim yapabilirsiniz.' : 'An early choice opens or closes later options. Closed paths fade in the tree. Go back and make a different early choice.')}</div>
      ${prompt}${stopped ? `<p class="small muted">${esc(state.lang === 'tr' ? 'Durduruldu. Sıfırla ile başa dönün.' : 'Stopped. Reset to start over.')}</p>` : ''}
      <div class="row"><button class="btn small" data-action="path-stop">${esc(t('stop'))}</button><button class="btn small" data-action="path-reset">${esc(t('reset'))}</button></div>
      <div class="chart-box tree"><svg viewBox="0 0 760 300" role="img" aria-label="${esc(t('c_path'))}">${svg}</svg></div>
      <div class="inset"><h4 style="margin-top:0">${esc(t('mechVsHist'))}</h4><p class="small prose" style="margin:0">${esc(state.lang === 'tr' ? 'Ağaç kurgusaldır ve yalnızca yol bağımlılığı mekanizmasını gösterir. Kitaptaki örnekler (Winchester tepesi, VHS–Betamax, köpek ırkları) gerçek olaylardır; bu ağaç onların nasıl geliştiğini modellemez.' : 'The tree is fictional and only shows the path-dependence mechanism. The book\'s examples (Winchester\'s hill, VHS–Betamax, dog breeds) are real events; this tree does not model how they unfolded.')}</p></div>
      <div class="row"><button class="btn small" data-action="open-case" data-id="winchester">${esc(t('backToCase'))}: ${esc(tx(byId('winchester').title))}</button><button class="btn small" data-action="open-case" data-id="vhs-betamax">${esc(tx(byId('vhs-betamax').title))}</button></div></div>`;
  } else {
    const h = state.concept.hind; const tr = state.lang === 'tr';
    const clues = tr ? ['Bir risk haritası bölgedeki bazı ülkeleri "istikrarlı" diye yeşile boyuyor (2010).', 'Siyaset biliminde yaygın kuram: diktatörlükler baskıcıdır ama istikrar üretir.', 'Bazı liderler on yıllardır iktidarda.', 'Aralık 2010: Tunus\'ta bir seyyar satıcı kendini ateşe veriyor.'] : ['A risk map shades some countries in the region green as "stable" (2010).', 'A common theory in political science: dictatorships are repressive but produce stability.', 'Some leaders have been in power for decades.', 'December 2010: a street vendor in Tunisia sets himself on fire.'];
    const outcome = tr ? 'Sonuç (kitaba göre): Protestolar yayılır; aylar içinde Ben Ali sürgüne gider, Mübarek tutuklanır, Kaddafi öldürülür. "Otoriter dayanıklılık" kuramı çöker. Klaas\'ın sorusu açık kalır: kuram mı yanlıştı, dünya mı değişti?' : 'Outcome (per the book): protests spread; within months Ben Ali flees, Mubarak is arrested, Gaddafi is killed. The "authoritarian durability" theory collapses. Klaas\'s question stays open: was the theory wrong, or did the world change?';
    if (h.stage === 0) body = `<div class="col"><div class="inset small">${esc(tr ? 'Önce yalnızca o anda bilinen ipuçlarını okuyun ve olası iki sonuç yazın. Sonuç açılınca tahminleriniz değiştirilmeden yanlarında gösterilir.' : 'First read only the clues known at the time and write two possible outcomes. When the outcome is revealed, your guesses are shown unchanged beside it.')}</div>
      <ol class="prose">${clues.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
      <label class="lbl" for="h1">${esc(tr ? 'Olası sonuç 1' : 'Possible outcome 1')}</label><textarea id="h1" data-draft="h1" data-fk="h1">${esc(state.drafts.h1 || '')}</textarea>
      <label class="lbl" for="h2">${esc(tr ? 'Olası sonuç 2' : 'Possible outcome 2')}</label><textarea id="h2" data-draft="h2" data-fk="h2">${esc(state.drafts.h2 || '')}</textarea>
      <div class="row"><button class="btn small on" data-action="hind-reveal">${esc(tr ? 'Tahminleri kilitle ve sonucu aç' : 'Lock guesses and reveal')}</button><button class="btn small" data-action="hind-reset">${esc(t('reset'))}</button></div></div>`;
    else body = `<div class="col"><div class="two"><div class="card"><h4 style="margin-top:0">${esc(tr ? 'Tahminleriniz (değiştirilmedi)' : 'Your guesses (unchanged)')}</h4><ol><li>${esc(h.g1 || '—')}</li><li>${esc(h.g2 || '—')}</li></ol></div><div class="card"><h4 style="margin-top:0">${esc(tr ? 'Gerçekleşen' : 'What happened')}</h4><p class="prose">${esc(outcome)}</p><p class="small muted">${esc(t('pdfP'))} 185–186</p></div></div>
      <label class="lbl" for="h3"><strong>${esc(tr ? 'Sonucu öğrendikten sonra hangi ipucu sana daha önemli görünmeye başladı?' : 'After learning the outcome, which clue started to seem more important to you?')}</strong></label><textarea id="h3" data-draft="h3" data-fk="h3">${esc(state.drafts.h3 || '')}</textarea>
      <div class="row"><button class="btn small" data-action="hind-stop">${esc(t('stop'))}</button><button class="btn small" data-action="hind-reset">${esc(t('reset'))}</button></div>
      <div class="inset"><h4 style="margin-top:0">${esc(t('mechVsHist'))}</h4><p class="small prose" style="margin:0">${esc(tr ? 'Deney geriye dönük açıklama eğilimini gösterir: sonucu bildikten sonra bazı ipuçları "apaçık" görünür. Bu, olayın o anda öngörülebilir olduğunu kanıtlamaz.' : 'The exercise shows hindsight bias: once the outcome is known some clues look "obvious". That does not prove the event was predictable at the time.')}</p></div>
      <button class="btn small" data-action="open-case" data-id="arab-spring-2010" style="align-self:flex-start">${esc(t('backToCase'))}: ${esc(tx(byId('arab-spring-2010').title))}</button></div>`;
  }
  return `<section class="panel"><div class="phead"><h2>${esc(t('conceptsTitle'))}</h2></div>
    <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button class="tab" role="tab" aria-selected="${tab === k}" data-action="concept-tab" data-v="${k}">${esc(t(l))}</button>`).join('')}</div>
    <div class="pbody">${body}</div></section>`;
}
function resetSens() { const s = { r: 3.9, x0: 0.2, d: 0.000001 }; s.a = [s.x0]; s.b = [s.x0 + s.d]; state.concept.sens = s; return s; }
function stepSens() { const s = state.concept.sens || resetSens(); if (s.a.length > 60) return false; const a = s.a[s.a.length - 1], b = s.b[s.b.length - 1]; s.a.push(s.r * a * (1 - a)); s.b.push(s.r * b * (1 - b)); return true; }
let sensTimer = null;
function toggleSensRun() { if (state.concept.sensRun) { clearInterval(sensTimer); sensTimer = null; state.concept.sensRun = false; render(); return; } state.concept.sensRun = true; sensTimer = setInterval(() => { if (!stepSens()) { clearInterval(sensTimer); state.concept.sensRun = false; } render(); }, state.motion === 'reduced' ? 60 : 140); render(); }

/* ---------- tanışma pratiği ---------- */
const SETTINGS = {
  friends: { name: 'Ada', detail: L('Ortak arkadaşınız Deniz\'in doğum günü pikniği. Masada kimsenin tarifini bilmediği baharatlı bir salata var; ikiniz aynı anda kepçeye uzanıyorsunuz.', 'Your mutual friend Deniz\'s birthday picnic. There\'s a spiced salad nobody knows the recipe for; you both reach for the spoon at the same moment.'), topic: L('salata', 'salad') },
  book: { name: 'Elif', detail: L('Bir romanın yazarıyla yapılan panel az önce bitti. İkiniz de salondan yeni çıktınız ve çay masasının yanında, ellerinizde imzalatılacak kitaplarla duruyorsunuz.', 'A panel with a novelist has just ended. You\'ve both just come out of the hall and are standing by the tea table holding books to be signed.'), topic: L('panel', 'panel') },
  workshop: { name: 'Selin', detail: L('Seramik atölyesinde fırının boşalmasını bekliyorsunuz. Onun kâsesinin kenarında küçük bir çatlak var; seninki biraz yamuk çıkmış.', 'At a ceramics workshop you\'re both waiting for the kiln to be emptied. Her bowl has a small crack on the rim; yours came out a bit lopsided.'), topic: L('kâse', 'bowl') }
};
const P = {
  tr: {
    friends: { greet: ['Selam! Bu salatanın tarifini bilen var mı acaba?', 'Merhaba.', 'Selam, ben de tam kalkıyordum.'], open: ['İçinde nar ekşisi var gibi; ben bayıldım. Sen Deniz\'i nereden tanıyorsun?', 'Bilmem, güzelmiş.', 'Güzel soru ama şimdi gitmem gerekiyor, yarın erken kalkacağım.'], closed: ['Evet, bayağı beğendim. Sen?', 'Evet.', 'Evet. Ama ben artık çıkıyorum.'], follow: ['Aslında annemin yaptığı bir tarife benziyor; ondan aklıma takıldı. Sen yemek yapar mısın?', 'Annemin tarifine benziyor biraz.'], stmt: ['Ha, ilginç. Sen nasıl tanıştın onlarla?', 'Hı hı.'], leave: 'Gerçekten gitmem gerekiyor. İyi akşamlar.', closeOk: 'Ben de memnun oldum, iyi akşamlar!', appearance: ['Teşekkürler. Salatayı denedin mi bu arada?', 'Hmm, teşekkürler.'], late: 'Çok keyifliydi, ben bir su alacağım şimdi.' },
    book: { greet: ['Merhaba! Panel güzeldi, değil mi?', 'Merhaba.', 'Merhaba, ben de çıkıyordum.'], open: ['Yazarın karakterleri yazarken onları dinlediğini söylemesi aklımda kaldı. Seninki?', 'Son kısmı.', 'Son kısmı sevdim ama şimdi arkadaşıma yetişmem gerek.'], closed: ['Evet, okudum; ikinci yarısı daha güçlü bence. Sen okudun mu?', 'Evet.', 'Evet. Ama ben artık gitmeliyim.'], follow: ['Bence en çok da sessiz sahnelerde işe yarıyor. Sen hangi sahneyi sevdin?', 'Sessiz sahnelerde güzel.'], stmt: ['Anlıyorum. Sen bu yazarı nereden keşfettin?', 'Olabilir.'], leave: 'Gerçekten gitmem gerekiyor. İyi akşamlar.', closeOk: 'Ben de memnun oldum, iyi akşamlar!', appearance: ['Teşekkürler. Kitabı imzalatacak mısın?', 'Hmm, teşekkürler.'], late: 'Çok güzel sohbetti, ben sıraya gireyim artık.' },
    workshop: { greet: ['Selam! Fırın biraz gecikti galiba.', 'Selam.', 'Selam, ben de çıkmak üzereydim.'], open: ['Çatlak beni üzdü ama sanırım kenarı ince bıraktım. Seninki nasıl çıktı?', 'Biraz çatladı.', 'Güzel soru ama yetişmem gereken bir yer var, ben çıkıyorum.'], closed: ['Evet, ilk dönemim. Sen?', 'Evet.', 'Evet. Ama ben artık gidiyorum.'], follow: ['Kenarı biraz daha kalın bırakmayı deneyeceğim. Sen sırlamayı mı daha çok seviyorsun, çarkı mı?', 'Kenarı kalın bırakacağım.'], stmt: ['Ha, güzel. Sen ne zamandır geliyorsun?', 'Anladım.'], leave: 'Gerçekten gitmem gerekiyor. İyi akşamlar.', closeOk: 'Ben de memnun oldum, iyi akşamlar!', appearance: ['Teşekkürler. Seninki de fena görünmüyor bu arada.', 'Hmm, teşekkürler.'], late: 'Çok keyifliydi, ben kâsemi alayım artık.' }
  },
  en: {
    friends: { greet: ['Hi! Does anyone know the recipe for this salad?', 'Hi.', 'Hi, I was actually just leaving.'], open: ['There\'s pomegranate molasses in it, I think — I love it. How do you know Deniz?', 'Not sure, it\'s nice.', 'Good question, but I need to go now — early start tomorrow.'], closed: ['Yes, I really like it. You?', 'Yes.', 'Yes. But I\'m heading off now.'], follow: ['It reminds me of my mum\'s recipe, that\'s why I\'m curious. Do you cook?', 'A bit like my mum\'s recipe.'], stmt: ['Oh, interesting. How did you meet them?', 'Mm-hm.'], leave: 'I really do need to go. Have a good evening.', closeOk: 'Nice to meet you too, have a good evening!', appearance: ['Thanks. Have you tried the salad, by the way?', 'Hm, thanks.'], late: 'This was fun — I\'m going to grab some water now.' },
    book: { greet: ['Hi! The panel was good, wasn\'t it?', 'Hi.', 'Hi, I was just heading out.'], open: ['What stayed with me was the author saying she listens to her characters. And you?', 'The last part.', 'I liked the last part, but I need to catch my friend now.'], closed: ['Yes, I\'ve read it; the second half is stronger, I think. Have you?', 'Yes.', 'Yes. But I should go now.'], follow: ['I think it works best in the quiet scenes. Which scene did you like?', 'It\'s nice in the quiet scenes.'], stmt: ['I see. How did you discover this author?', 'Could be.'], leave: 'I really do need to go. Have a good evening.', closeOk: 'Nice to meet you too, have a good evening!', appearance: ['Thanks. Are you getting your book signed?', 'Hm, thanks.'], late: 'Lovely chat — I\'ll join the queue now.' },
    workshop: { greet: ['Hi! The kiln\'s running late, I think.', 'Hi.', 'Hi, I was about to leave.'], open: ['The crack bugged me, but I think I left the rim too thin. How did yours turn out?', 'It cracked a bit.', 'Good question, but I have somewhere to be — I\'m off.'], closed: ['Yes, it\'s my first term. You?', 'Yes.', 'Yes. But I\'m leaving now.'], follow: ['I\'ll try leaving the rim a bit thicker. Do you prefer glazing or the wheel?', 'I\'ll leave the rim thicker.'], stmt: ['Oh, nice. How long have you been coming?', 'I see.'], leave: 'I really do need to go. Have a good evening.', closeOk: 'Nice to meet you too, have a good evening!', appearance: ['Thanks. Yours doesn\'t look bad either.', 'Hm, thanks.'], late: 'This was fun — I\'ll go get my bowl now.' }
  }
};
const FB = {
  tr: { open: 'Açık uçlu bir soru sordun: karşındakine anlatacak alan bıraktı.', closedTip: 'Kapalı soru da olur; arkasından bir açık soru sohbete alan açar.', follow: 'Karşındakinin söylediğine bağlandın: dinlediğini gösterir.', self: 'Kendinden de bir şey paylaştın: karşılıklılık.', hello: 'Selam verdin; ilk adım bu.', close: 'Kapanışı nazikçe yaptın. Bu tamamlanmış bir pratik.', leaveSeen: 'Ayrılma isteği geldi. Saygılı, kısa bir kapanış en doğru adım.', pressure: 'Karşı taraf gitmek istediğini söyledi. Israr etmek sınırı aşar; kısa bir vedayla bitirmek yeterli.', appearance: 'Görünüşe dair yorum yerine ortamdaki ortak bir ayrıntıyla devam etmek, karşı tarafa daha rahat bir alan bırakır.', contact: 'Bu prova iletişim bilgisi almayı hedef olarak ölçmez. Karşılıklı ilgi açıkça yoksa sormamak daha saygılıdır.', brief: 'Kısa cevabın nedenini bilemeyiz. Bir açık soru daha deneyebilir ya da nazikçe ayrılabilirsin.', compare: 'Aynı cümle, farklı kurgusal koşullar: karşı tarafın zamanı, ilgisi ve tercihleri sonucu değiştirir. Bu sonuçlardan gerçek bir kişinin ne düşündüğü çıkarılamaz.' },
  en: { open: 'You asked an open question: it left room for her to talk.', closedTip: 'Closed questions are fine; an open one after it makes room for conversation.', follow: 'You built on what she said: it shows you were listening.', self: 'You shared something about yourself: reciprocity.', hello: 'You said hello; that\'s the first step.', close: 'You closed politely. This is a completed practice.', leaveSeen: 'She said she wants to leave. A short, respectful close is the right step.', pressure: 'She said she wants to go. Pushing past that crosses a line; a short goodbye is enough.', appearance: 'Rather than commenting on looks, continuing with a shared detail in the setting gives her more room.', contact: 'This rehearsal does not treat getting contact details as a goal. Without clear mutual interest, not asking is more respectful.', brief: 'We can\'t know why a reply is short. Try one more open question, or leave politely.', compare: 'Same line, different fictional conditions: the other person\'s time, interest and preferences change the result. Nothing here tells you what a real person thinks.' }
};
const RX = {
  close: /memnun oldum|iyi akşamlar|iyi günler|görüşürüz|kendine iyi bak|hoşça kal|iyi eğlenceler|nice to meet|have a good|take care|see you|bye|goodbye|good night/i,
  openQ: /\b(ne|neyi|neler|nasıl|neden|niye|hangi|kim|nerede|nereden|what|how|why|which|who|where)\b/i,
  greet: /^(selam|merhaba|merhabalar|iyi akşamlar|hi|hello|hey)\b/i,
  appearance: /güzelsin|çok güzel görün|gözlerin|tatlısın|seksi|çekici|beautiful|pretty|gorgeous|hot\b|sexy|cute/i,
  contact: /numara|telefon|instagram|whatsapp|number|phone|socials/i,
  pressure: /biraz daha|bekle|gitme|kal |kalsana|bir dakika|stay|wait|don.t go|one more|just a minute/i,
  self: /\b(ben|bence|benim|bana|i think|i\b|my\b|me\b)/i
};
function startPractice() {
  const pr = state.practice;
  pr.seed = (pr.seed || 7) + 1; Platform.storage.set('pseed', pr.seed);
  const rnd = mulberry32(pr.seed);
  const pick = sit => sit === 'v_random' ? ['v_open', 'v_brief', 'v_leaving'][Math.floor(rnd() * 3)] : sit;
  pr.active = true; pr.ended = false; pr.completed = false; pr.msgs = []; pr.tried = {}; pr.cmp = null; pr.steps = {};
  if (pr.compare) pr.cmpVariants = [pick(pr.sitA), pick(pr.sitB)];
  pr.ps = { variant: pick(pr.situation), turn: 0, left: false, leaveSaid: false, last: '' };
  pr.msgs.push({ who: 'sys', text: tx(SETTINGS[pr.setting].detail) });
}
function partnerReply(ps, text) { const r = partnerReplyCore(ps, text); const f = FB[state.lang]; r.flags = { greet: RX.greet.test(text.trim()), open: r.fb.some(x => x.t === f.open), follow: r.fb.some(x => x.t === f.follow), close: !!r.done }; return r; }
function partnerReplyCore(ps, text) {
  const lang = state.lang, pool = P[lang][state.practice.setting], fbT = FB[lang]; const fb = [];
  const isQ = /\?|？/.test(text) || RX.openQ.test(text) && /^(ne|nasıl|neden|hangi|kim|nerede|what|how|why|which|who|where)/i.test(text.trim());
  const open = isQ && RX.openQ.test(text); const vi = { v_open: 0, v_brief: 1, v_leaving: 2 }[ps.variant];
  const words = s => new Set(s.toLocaleLowerCase(lang).split(/[^\p{L}]+/u).filter(w => w.length > 3));
  const lastW = words(ps.last); const follow = ps.last && [...words(text)].some(w => [...lastW].some(l => l.startsWith(w.slice(0, 5)) || w.startsWith(l.slice(0, 5))));
  let reply = '', done = false, left = false;
  if (RX.close.test(text) && ps.turn > 0 || RX.close.test(text) && ps.leaveSaid) { reply = pool.closeOk; fb.push({ k: 'ok', t: fbT.close }); done = true; left = true; return { reply, fb, done, left }; }
  if (ps.leaveSaid && (RX.pressure.test(text) || RX.contact.test(text) || isQ)) { reply = pool.leave; fb.push({ k: 'tip', t: fbT.pressure }); left = true; done = false; return { reply, fb, done, left, stopped: true }; }
  if (RX.contact.test(text)) fb.push({ k: 'tip', t: fbT.contact });
  if (RX.appearance.test(text)) { reply = pool.appearance[vi === 0 ? 0 : 1]; fb.push({ k: 'tip', t: fbT.appearance }); }
  else if (vi === 2 && ps.turn <= 1 && (isQ || ps.turn === 1)) { reply = open ? pool.open[2] : isQ ? pool.closed[2] : pool.greet[2]; ps.leaveSaid = true; }
  else if (ps.turn === 0 && RX.greet.test(text) && !isQ) { reply = pool.greet[vi]; if (vi === 2) ps.leaveSaid = true; }
  else if (follow && ps.turn > 0) { reply = pool.follow[vi === 0 ? 0 : 1]; }
  else if (open) { reply = pool.open[vi]; if (vi === 2) ps.leaveSaid = true; }
  else if (isQ) { reply = pool.closed[vi]; if (vi === 2) ps.leaveSaid = true; }
  else { reply = pool.stmt[vi === 0 ? 0 : 1]; }
  if (vi === 0 && ps.turn >= 5 && !ps.leaveSaid) { reply = pool.late; ps.leaveSaid = true; }
  if (RX.greet.test(text)) fb.push({ k: 'ok', t: fbT.hello });
  if (open) fb.push({ k: 'ok', t: fbT.open }); else if (isQ) fb.push({ k: 'tip', t: fbT.closedTip });
  if (follow && ps.turn > 0) fb.push({ k: 'ok', t: fbT.follow });
  if (RX.self.test(text) && !isQ) fb.push({ k: 'ok', t: fbT.self });
  if (vi === 1) fb.push({ k: 'tip', t: fbT.brief });
  if (ps.leaveSaid) fb.push({ k: 'tip', t: fbT.leaveSeen });
  ps.turn++; ps.last = reply;
  return { reply, fb, done, left };
}
function practiceSay(text) {
  const pr = state.practice; text = text.trim(); if (!text || !pr.active) return;
  if (pr.compare && !pr.cmp) {
    const res = pr.cmpVariants.map(v => { const ps = { variant: v, turn: 0, left: false, leaveSaid: false, last: '' }; const r = partnerReply(ps, text); return { ps, r }; });
    pr.cmp = { text, res }; delete state.drafts['ptext']; render(); return;
  }
  pr.msgs.push({ who: 'me', text });
  const r = partnerReply(pr.ps, text);
  pr.msgs.push({ who: 'them', text: r.reply, fb: r.fb }); pr.steps = pr.steps || {}; Object.keys(r.flags).forEach(k => { if (r.flags[k]) pr.steps[k] = true; });
  if (r.done) { pr.completed = true; pr.ended = true; pr.active = false; pr.msgs.push({ who: 'sys', text: t('pDone') }); }
  else if (r.stopped) { pr.ended = true; pr.active = false; }
  delete state.drafts['ptext']; render();
}
function practiceHint() {
  const pr = state.practice, tr = state.lang === 'tr', ps = pr.ps; let h;
  const topic = tx(SETTINGS[pr.setting].topic);
  if (!ps || ps.turn === 0) h = tr ? `Ortamdaki ayrıntıdan başlayan kısa bir selam ve açık soru dene. Örn: "Merhaba, ${pr.setting === 'book' ? 'panelde en çok hangi fikir aklında kaldı' : pr.setting === 'friends' ? 'bu salatada ne var sence' : 'kâsen nasıl çıktı'}?"` : `Try a short hello tied to the setting and an open question. E.g. "Hi, ${pr.setting === 'book' ? 'which idea from the panel stayed with you' : pr.setting === 'friends' ? 'what do you think is in this salad' : 'how did your bowl turn out'}?"`;
  else if (ps.leaveSaid) h = tr ? 'Ayrılmak istediğini söyledi. Kapanış örneği: "Tanıştığıma memnun oldum, iyi akşamlar."' : 'She said she wants to go. A closing example: "Nice to meet you, have a good evening."';
  else if (ps.variant === 'v_brief') h = tr ? `Kısa cevabın nedenini bilemeyiz. Söylediği bir kelimeyi alıp (${topic}) bir takip sorusu deneyebilir ya da nazikçe ayrılabilirsin.` : `We can't know why her answers are short. Pick up a word she used (${topic}) for a follow-up, or leave politely.`;
  else h = tr ? 'Son söylediğinden bir ayrıntı seç ve ona bağlı bir soru sor; sonra kendinden de kısa bir şey paylaş.' : 'Pick a detail from what she just said and ask about it; then share something short about yourself.';
  pr.msgs.push({ who: 'sys', text: '💡 ' + h }); render();
}
function reflectHTML() {
  const pr = state.practice; const goals = ['g_hello', 'g_open', 'g_follow', 'g_exit'];
  return `<div class="inset col"><h4 style="margin:0">${esc(t('pReflect'))}</h4>${pr.completed ? '' : `<p class="small muted" style="margin:0">${esc(t('pStopped'))}</p>`}
    ${['r1', 'r2', 'r3'].map((k, i) => `<label class="lbl" for="p${k}">${esc(t('pR' + (i + 1)))}</label><textarea id="p${k}" data-draft="p${k}" data-fk="p${k}">${esc(state.drafts['p' + k] || '')}</textarea>`).join('')}
    <div><span class="lbl">${esc(t('pTried'))}</span><div class="row">${goals.map(g => `<label class="row" style="gap:4px"><input type="checkbox" data-action="p-tried" data-v="${g}" ${pr.tried[g] ? 'checked' : ''}> ${esc(t(g))}</label>`).join('')}</div></div>
    <div class="row"><button class="btn on" data-action="p-save">${esc(t('pSaveJournal'))}</button><button class="btn" data-action="p-exit">${esc(t('pExitNoSave'))}</button></div></div>`;
}
function exitPractice() { const pr = state.practice; pr.active = false; pr.ended = false; pr.completed = false; pr.msgs = []; pr.cmp = null; pr.ps = null;['pr1', 'pr2', 'pr3', 'ptext'].forEach(k => delete state.drafts[k]); }

/* ===== Arayüz v2: sahne odaklı düzen ===== */
const ICONS = { atlas: '◎', concepts: '∿', practice: '◌', notes: '✎' };
function headerHTML() {
  const nav = [['atlas', 'navAtlas'], ['concepts', 'navConcepts'], ['practice', 'navPractice'], ['notes', 'navNotes']];
  return `<header class="topbar">
    <div class="brand"><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="none" stroke="var(--accent)" stroke-width="2"/><path d="M4 14 C9 9 13 17 20 10" fill="none" stroke="var(--accent)" stroke-width="2"/><path d="M12 12 C14 15 17 16 20 16" fill="none" stroke="var(--hyp)" stroke-width="2" stroke-dasharray="2 2"/></svg><span class="brand-name">Fluke Atlas</span><span class="pill">${esc(t('proto'))}</span></div>
    <nav class="nav" aria-label="Fluke Atlas">${nav.map(([v, k]) => `<button class="navbtn ${state.view === v ? 'on' : ''}" data-action="view" data-v="${v}" aria-current="${state.view === v}"><span aria-hidden="true">${ICONS[v]}</span> ${esc(t(k))}</button>`).join('')}</nav>
    <select class="mnav" data-action="mview" aria-label="${esc(state.lang === 'tr' ? 'Görünüm' : 'View')}">${nav.map(([v, k]) => `<option value="${v}" ${state.view === v ? 'selected' : ''}>${esc(t(k))}</option>`).join('')}</select>
    <div class="quick">
      <div class="seg desk-only" role="group" aria-label="${esc(t('themeLbl'))}"><button class="btn small" data-action="theme" data-v="dark" aria-pressed="${state.theme === 'dark'}" title="${esc(t('themeDark'))}">☾<span class="lbltxt"> ${esc(t('themeDark'))}</span></button><button class="btn small" data-action="theme" data-v="light" aria-pressed="${state.theme === 'light'}" title="${esc(t('themeLight'))}">☀<span class="lbltxt"> ${esc(t('themeLight'))}</span></button></div>
      <div class="seg desk-only" role="group" aria-label="${esc(t('langLbl'))}"><button class="btn small" data-action="lang" data-v="tr" aria-pressed="${state.lang === 'tr'}" lang="tr">TR</button><button class="btn small" data-action="lang" data-v="en" aria-pressed="${state.lang === 'en'}" lang="en">EN</button></div>
      <div class="settings-wrap"><button class="btn small" data-action="settings" aria-expanded="${!!state.settingsOpen}" aria-label="${esc(state.lang === 'tr' ? 'Ayarlar' : 'Settings')}">⚙</button>
        <div class="prefs ${state.settingsOpen ? 'open' : ''}" role="group">
          <div class="row mobile-only"><div class="seg" role="group" aria-label="${esc(t('themeLbl'))}"><button class="btn small" data-action="theme" data-v="dark" aria-pressed="${state.theme === 'dark'}">☾ ${esc(t('themeDark'))}</button><button class="btn small" data-action="theme" data-v="light" aria-pressed="${state.theme === 'light'}">☀ ${esc(t('themeLight'))}</button></div>
          <div class="seg" role="group" aria-label="${esc(t('langLbl'))}"><button class="btn small" data-action="lang" data-v="tr" aria-pressed="${state.lang === 'tr'}">TR</button><button class="btn small" data-action="lang" data-v="en" aria-pressed="${state.lang === 'en'}">EN</button></div></div>
          <button class="btn small" data-action="motion" aria-pressed="${state.motion === 'reduced'}">${esc(t('motionLbl'))}: ${esc(state.motion === 'reduced' ? t('motionReduced') : t('motionNormal'))}</button>
          <button class="btn small" data-action="tour-restart">${esc(state.lang === 'tr' ? 'Tanıtımı yeniden göster' : 'Show the intro again')}</button>
          <span class="small muted">${esc(t('keyHelp'))}</span>
        </div></div>
    </div>
  </header>`;
}

function catalogHTML() {
  const cv = coverage();
  const types = ['all', 'historical', 'natural', 'thought', 'hypothetical', 'fiction'];
  let body = '';
  if (state.catTab === 'cases') {
    const q = state.q.trim().toLocaleLowerCase(state.lang);
    const list = CASES.filter(c => (state.type === 'all' || c.type === state.type) && (!state.onlyPlayable || isPlayable(c)) &&
      (!q || [tx(c.title), tx(c.summary), tx(c.place), tx(c.date), (c.people || []).join(' ')].join(' ').toLocaleLowerCase(state.lang).includes(q)))
      .sort((a, b) => a.ch - b.ch || (a.pdf[0] - b.pdf[0]));
    const curCh = (cur() || {}).ch;
    const groups = CHAPTERS.map(ch => ({ ch, items: list.filter(c => c.ch === ch.n), all: CASES.filter(c => c.ch === ch.n) })).filter(g => g.items.length);
    const html = groups.map(g => {
      const open = q || state.onlyPlayable || state.type !== 'all' || state.chOpen[g.ch.n] === true || (state.chOpen[g.ch.n] === undefined && g.ch.n === curCh);
      const pl = g.all.filter(isPlayable).length;
      return `<li class="ch-group"><button class="ch-head" data-action="ch-toggle" data-n="${g.ch.n}" aria-expanded="${!!open}">
        <span class="chev" aria-hidden="true">${open ? '▾' : '▸'}</span><span class="grow"><span class="ch-no">${g.ch.n}</span> ${esc(tx(g.ch.title))}</span>
        <span class="ch-count" title="${esc(t('playable'))}">${pl}/${g.all.length}</span></button>
        <span class="ch-prog" aria-hidden="true"><i style="width:${Math.round(pl / g.all.length * 100)}%"></i></span>
        ${open ? `<ul class="cat-list">${g.items.map(c => {
          const p = isPlayable(c); const stt = t('st_' + c.status);
          return `<li class="cat-item"><button data-action="open-case" data-id="${c.id}" aria-current="${c.id === state.caseId}" title="${esc(t('t_' + c.type) + ' · ' + stt + ' · ' + t('pdfP') + ' ' + pagesStr(c.pdf))}">
            <span class="ci-icon ${p ? 'play' : 'inv'}" aria-hidden="true">${p ? '▶' : '○'}</span>
            <span class="ci-body"><span class="cat-title">${esc(tx(c.title))}</span><span class="cat-meta">${esc(tx(c.date) || t('noDate'))}</span></span>
            ${c.status === 'conflict' ? `<span class="ci-flag" aria-hidden="true" title="${esc(t('st_conflict'))}">!</span>` : ''}${c.sensitive ? `<span class="ci-flag sens" aria-hidden="true" title="${esc(t('sensitive'))}">◐</span>` : ''}
            <span class="sr-only">${esc(p ? t('playable') : t('inventory'))}, ${esc(t('t_' + c.type))}, ${esc(stt)}</span></button></li>`;
        }).join('')}</ul>` : ''}</li>`;
    }).join('');
    body = `<div class="col">
      <div class="search-row"><input type="search" data-draft="catq" value="${esc(state.q)}" placeholder="${esc(t('search'))}" aria-label="${esc(t('search'))}" data-fk="catq">
        <select data-action="cat-type-sel" aria-label="${esc(state.lang === 'tr' ? 'Tür' : 'Type')}">${types.map(ty => `<option value="${ty}" ${state.type === ty ? 'selected' : ''}>${esc(ty === 'all' ? t('tAll') : t('t_' + ty))}</option>`).join('')}</select></div>
      <div class="row small"><label class="row" style="gap:4px"><input type="checkbox" data-action="only-playable" ${state.onlyPlayable ? 'checked' : ''}> ▶ ${esc(t('onlyPlayable'))}</label><span class="spacer"></span><button class="btn ghost small" data-action="ch-all" data-v="1" title="${esc(state.lang === 'tr' ? 'Tüm bölümleri aç' : 'Expand all chapters')}" aria-label="${esc(state.lang === 'tr' ? 'Tüm bölümleri aç' : 'Expand all chapters')}">▾▾</button><button class="btn ghost small" data-action="ch-all" data-v="0" title="${esc(state.lang === 'tr' ? 'Tüm bölümleri kapat' : 'Collapse all chapters')}" aria-label="${esc(state.lang === 'tr' ? 'Tüm bölümleri kapat' : 'Collapse all chapters')}">▸▸</button></div>
      <div class="legend small"><span><span class="ci-icon play">▶</span> ${esc(t('playable'))}</span><span><span class="ci-icon inv">○</span> ${esc(t('inventory'))}</span><span><span class="ci-flag">!</span> ${esc(t('st_conflict'))}</span></div>
      <ul class="cat-list groups" aria-label="${esc(t('catalog'))}">${html || `<li class="muted">—</li>`}</ul></div>`;
  } else {
    const rows = CHAPTERS.map(ch => { const cs = CASES.filter(c => c.ch === ch.n); return `<tr><td>${ch.n}</td><td>${esc(tx(ch.title))}<div class="muted">${esc(t('pdfP'))} ${ch.pdf[0]}–${ch.pdf[1]}</div></td><td class="num">${cs.length}</td><td class="num">${cs.filter(isPlayable).length}</td></tr>`; }).join('');
    const stat = (n, l, cls = '') => `<div class="kpi ${cls}"><span class="n">${n}</span><span class="l">${esc(l)}</span></div>`;
    body = `<div class="col">
      <p class="small muted" style="margin:0">${esc(t('cvComputed'))}</p>
      <div class="kpis">${stat(cv.chapters + '/' + cv.chaptersTotal, t('cvChapters'))}${stat(cv.unique, t('cvUnique'))}${stat(cv.hist, t('cvHist'))}${stat(cv.playable, t('cvPlayable'), 'acc')}${stat(cv.pending, t('cvPending'))}${stat(cv.conflict, t('cvConflict'), 'warn')}</div>
      <h3>${esc(t('cvByChapter'))}</h3>
      <table class="tbl"><thead><tr><th>#</th><th>${esc(state.lang === 'tr' ? 'Bölüm' : 'Chapter')}</th><th class="num">${esc(state.lang === 'tr' ? 'Vaka' : 'Cases')}</th><th class="num">▶</th></tr></thead><tbody>${rows}</tbody></table>
      <h3>${esc(t('cvPendingList'))} (${cv.notPlayableHist.length})</h3>
      <ul class="tight small">${cv.notPlayableHist.map(c => `<li><button class="btn ghost small" data-action="open-case" data-id="${c.id}">${esc(tx(c.title))}</button> <span class="muted">${esc(tx(c.pending))}</span></li>`).join('')}</ul>
      <h3>${esc(t('cvMethod'))}</h3><p class="small prose">${esc(tx(SCAN_METHOD))}</p><p class="small prose muted">${esc(tx(BOOK.printNote))}</p>
    </div>`;
  }
  return `<aside class="panel side left ${state.drawer === 'left' ? 'open' : ''}" id="left" aria-label="${esc(t('catalog'))}">
    <div class="phead"><h2>${esc(t('catalog'))}</h2><span class="spacer"></span>
      <div class="seg"><button class="btn small" data-action="cat-tab" data-v="cases" aria-pressed="${state.catTab === 'cases'}">${esc(t('tabCases'))}</button><button class="btn small" data-action="cat-tab" data-v="coverage" aria-pressed="${state.catTab === 'coverage'}">${esc(t('tabCoverage'))}</button></div>
      <button class="btn small mob-close" data-action="drawer" data-v="" aria-label="${esc(t('close'))}">✕</button></div>
    <div class="pbody">${body}</div></aside>`;
}

function tourHTML() {
  if (state.tourDone || state.view !== 'atlas') return '';
  const tr = state.lang === 'tr';
  const steps = tr ? [['▶', 'Oynat\'a bas', 'Sahneler kendiliğinden ilerler; zaman çizgisinde istediğin sahneye atlayabilirsin.'], ['→', 'Bir oka tıkla', '"Nedenler" sekmesinde her okun üstünde bağın türü yazar: kaynakta belirtilen, Klaas\'ın yorumu ya da varsayım.'], ['⑂', 'Başka ne olabilirdi?', 'Bir dönüm noktası seç, iki alternatif dalı yan yana karşılaştır, not al.']]
    : [['▶', 'Press Play', 'Scenes advance on their own; jump to any scene on the timeline.'], ['→', 'Click an arrow', 'In "Causes" each arrow is labelled: stated in source, Klaas\'s interpretation or assumption.'], ['⑂', 'What else could have happened?', 'Pick a turning point, compare two branches side by side, take notes.']];
  const i = state.tourStep || 0; const s = steps[i];
  return `<div class="tour" role="dialog" aria-label="${esc(tr ? 'Kısa tanıtım' : 'Quick intro')}"><span class="tour-ic" aria-hidden="true">${s[0]}</span><div class="grow"><strong>${i + 1}/3 · ${esc(s[1])}</strong><div class="small">${esc(s[2])}</div></div>
    <div class="row"><button class="btn small" data-action="tour-skip">${esc(tr ? 'Geç' : 'Skip')}</button><button class="btn small on" data-action="tour-next">${esc(i < 2 ? (tr ? 'İleri' : 'Next') : (tr ? 'Başla' : 'Start'))}</button></div></div>`;
}

const yearOf = y => (typeof y === 'number' && y >= 1000 && y <= 2100 ? Math.floor(y) : null);
function stageHTML() {
  const c = cur();
  if (!isPlayable(c)) return inventoryHTML(c);
  const sc = curScene(), n = c.scenes.length;
  const tabs = [['scene', 'stScene'], ['causes', 'stCauses'], ['alt', 'stAlt']];
  let content = '';
  if (state.stageTab === 'scene') content = sceneTextHTML(c, sc);
  else if (state.stageTab === 'causes') content = causesHTML(c);
  else content = altHTML(c);
  const yr = yearOf(sc.year);
  const anim = state.animate && state.motion !== 'reduced' ? 'anim' : '';
  return `<div class="stage-wrap" id="center-inner">${tourHTML()}
    <section class="panel stage-card" aria-label="${esc(tx(c.title))}">
      <div class="stage-title"><h2>${esc(tx(c.title))}</h2><span class="small muted">${esc(t('chShort'))} ${c.ch} · ${esc(t('t_' + c.type))}</span>${c.status === 'conflict' ? `<span class="tag conflict">! ${esc(t('st_conflict'))}</span>` : c.status === 'checked' ? `<span class="tag ok">✓ ${esc(t('st_checked'))}</span>` : ''}</div>
      <div class="stage-visual ${anim}">
        <div class="vis-svg ${anim ? 'scene-in' : ''}">${visualSVG(sc.visual, sc)}</div>
        <div class="scene-head">${yr ? `<span class="scene-year yr-tick" data-to="${yr}">${yr}</span>` : ''}<span class="scene-date">${esc(tx(sc.date))}</span><span class="scene-place">${esc(tx(sc.place))}</span>
          <span class="chips"><span class="chipx">${esc(t('sceneOf', state.sceneIdx + 1, n))}</span>${sc.decision ? `<span class="chipx dec">◆ ${esc(state.lang === 'tr' ? 'Karar anı' : 'Decision point')}</span>` : ''}</span></div>
        <span class="rep-badge">${esc(t('rep'))}${sc.visual && sc.visual.schematic ? ' · ' + esc(t('schematic')) : ''}</span>
      </div>
      <div class="progress" aria-hidden="true"><i id="prog" style="width:${Math.min(100, state.elapsed / sceneMs() * 100)}%"></i></div>
      <div class="controls" role="toolbar" aria-label="${esc(state.lang === 'tr' ? 'Oynatma denetimleri' : 'Playback controls')}">
        <button class="btn icon" data-action="restart" aria-label="${esc(t('restart'))}" title="${esc(t('restart'))}">⏮</button>
        <button class="btn icon" data-action="prev" aria-label="${esc(t('prev'))}" title="${esc(t('prev'))}" ${state.sceneIdx === 0 ? 'disabled' : ''}>◀</button>
        <button class="btn on playbtn" data-action="toggle-play" aria-label="${esc(state.playing ? t('pause') : t('play'))}" data-fk="playbtn">${state.playing ? '⏸ ' + esc(t('pause')) : '▶ ' + esc(t('play'))}</button>
        <button class="btn" data-action="next" aria-label="${esc(t('next'))}" title="${esc(t('next'))}" ${state.sceneIdx === n - 1 ? 'disabled' : ''}>${esc(t('next'))} ▶</button>
        <label class="row small speed" style="gap:4px">${esc(t('speed'))}<select data-action="speed" aria-label="${esc(t('speed'))}">${[0.5, 1, 1.5, 2].map(s => `<option value="${s}" ${state.speed === s ? 'selected' : ''}>${s}×</option>`).join('')}</select></label>
        <span class="spacer"></span><span class="small muted status">${state.playing ? '● ' : ''}${esc(state.playing ? t('livePlaying') : t('livePaused'))}</span>
      </div>
      <div class="narrative">
        <div class="obs"><h4>${esc(t('observed'))}</h4><div class="prose lead">${esc(tx(sc.observed))}</div>${sc.actors && sc.actors.length ? `<p class="small muted" style="margin:6px 0 0">${esc(t('actors'))}: ${esc(sc.actors.join(', '))}</p>` : ''}</div>
        <div class="know"><div class="know-toggle seg" role="group" aria-label="${esc(t('knewThen'))} / ${esc(t('knowNow'))}">
          <button class="btn small" data-action="know" data-v="then" aria-pressed="${state.know === 'then'}">${esc(t('knewThen'))}</button>
          <button class="btn small" data-action="know" data-v="now" aria-pressed="${state.know === 'now'}">${esc(t('knowNow'))}</button></div>
          <div class="knowbox ${state.know}" aria-live="polite">${esc(tx(state.know === 'then' ? sc.then : sc.now))}</div>
          <button class="linkbtn small" data-action="open-source">📖 ${esc(t('pdfP'))} ${esc(scenePdf(sc))} · ${esc(t('sources'))} →</button></div>
      </div>
    </section>
    ${timelineHTML(c)}
    <section class="panel tabpanel" aria-label="${esc(t(tabs.find(x => x[0] === state.stageTab)[1]))}">
      <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button class="tab" role="tab" aria-selected="${state.stageTab === k}" data-action="stage-tab" data-v="${k}">${k === 'scene' ? '✎ ' : k === 'causes' ? '→ ' : '⑂ '}${esc(k === 'scene' ? (state.lang === 'tr' ? 'Sahne notları' : 'Scene notes') : t(l))}</button>`).join('')}</div>
      <div class="pbody">${content}</div>
    </section>
  </div>`;
}

function timelineHTML(c) {
  const sc = c.scenes, n = sc.length;
  const years = sc.map(s => s.year);
  const ok = years.every(y => typeof y === 'number');
  const min = ok ? Math.min(...years) : 0, max = ok ? Math.max(...years) : 0;
  const proportional = ok && max - min > 0 && max - min <= 400;
  let raw = sc.map((s, i) => (proportional ? (s.year - min) / (max - min) : (n === 1 ? 0.5 : i / (n - 1))));
  const pos = raw.slice(); const d = Math.min(isNarrow() ? 0.14 : 0.075, 1 / Math.max(1, n - 1));
  for (let i = 1; i < n; i++) pos[i] = Math.max(pos[i], pos[i - 1] + d);
  if (pos[n - 1] > 1) { pos[n - 1] = 1; for (let i = n - 2; i >= 0; i--) pos[i] = Math.min(pos[i], pos[i + 1] - d); }
  let ticks = '';
  if (proportional) {
    const a = min, b = max, span = b - a;
    if (span <= 1.5) { for (let m = Math.ceil(a * 12); m <= Math.floor(b * 12); m++) ticks += `<span class="tl-tick" style="left:${((m / 12 - a) / span * 100).toFixed(2)}%">${MONTHS[state.lang][((m % 12) + 12) % 12]}</span>`; }
    else { const st = [1, 2, 5, 10, 20, 50, 100].find(s => span / s <= (isNarrow() ? 4 : 9)) || 100; for (let y = Math.ceil(a / st) * st; y <= b; y += st) ticks += `<span class="tl-tick" style="left:${((y - a) / span * 100).toFixed(2)}%">${y}</span>`; }
  }
  const leaders = proportional ? sc.map((s, i) => `<span class="tl-true ${i === state.sceneIdx ? 'cur' : ''}" style="left:${(raw[i] * 100).toFixed(2)}%"></span>`).join('') : '';
  const gaps = sc.slice(1).map((s, i) => { if (!ok || proportional) return ''; const dy = s.year - sc[i].year; if (dy < 2) return ''; return `<span class="tl-gaplbl" style="left:${((pos[i] + pos[i + 1]) / 2 * 100).toFixed(2)}%">↔ ${esc(t('tlGap', Math.round(dy)))}</span>`; }).join('');
  const marks = sc.map((s, i) => `<button class="tl-mark ${i < state.sceneIdx ? 'past' : ''}" style="left:${(pos[i] * 100).toFixed(2)}%" data-action="goto" data-i="${i}" aria-current="${i === state.sceneIdx}" aria-label="${esc(t('sceneOf', i + 1, n) + ': ' + tx(s.date))}" title="${esc(tx(s.date) + ' · ' + tx(s.place))}">${i + 1}</button>`).join('');
  const cp = pos[state.sceneIdx]; const align = cp < 0.12 ? 'l' : cp > 0.88 ? 'r' : 'c';
  const fill = `<span class="tl-fill" style="width:${(cp * 100).toFixed(2)}%"></span>`;
  return `<section class="panel timeline" aria-label="${esc(t('timeline'))}">
    <button class="btn icon" data-action="prev" aria-label="${esc(t('prev'))}" ${state.sceneIdx === 0 ? 'disabled' : ''}>◀</button>
    <div class="tl-rail">
      <div class="tl-axis">${fill}${ticks}${leaders}</div>
      ${gaps}${marks}
      <span class="tl-cur ${align}" style="left:${(cp * 100).toFixed(2)}%">${esc(tx(sc[state.sceneIdx].date))}</span>
      <input class="tl-scrub" type="range" min="0" max="${n - 1}" step="1" value="${state.sceneIdx}" data-action="scrub" aria-label="${esc(t('scrub'))}" aria-valuetext="${esc(t('sceneOf', state.sceneIdx + 1, n) + ': ' + tx(sc[state.sceneIdx].date))}">
    </div>
    <button class="btn icon" data-action="next" aria-label="${esc(t('next'))}" ${state.sceneIdx === n - 1 ? 'disabled' : ''}>▶</button>
    <span class="tl-scale small muted" title="${esc(proportional ? t('tlProportional') : t('tlOrdinal'))}">${esc(proportional ? (state.lang === 'tr' ? 'Orantılı ölçek' : 'Proportional') : (state.lang === 'tr' ? 'Sıralı' : 'Ordinal'))}</span>
  </section>`;
}

function sceneTextHTML(c, sc) {
  const notes = state.notes.filter(nt => nt.target && nt.target.type === 'scene' && nt.target.caseId === c.id && nt.target.sceneId === sc.id);
  const dk = `scene-${c.id}-${sc.id}`;
  return `<div class="scene-text">
    <div class="inset"><label class="lbl" for="sn">${esc(t('sceneNotePh'))}</label>
      <textarea id="sn" data-draft="${dk}" data-fk="${dk}" placeholder="${esc(t('sceneNotePh'))}">${esc(state.drafts[dk] || '')}</textarea>
      <div class="row" style="margin-top:6px"><button class="btn small on" data-action="save-scene-note" data-dk="${dk}">${esc(t('attachScene'))}</button><span class="small muted">${esc(tx(sc.date))} · ${esc(t('pdfP'))} ${esc(scenePdf(sc))}</span></div>
      ${notes.map(nt => noteItemHTML(nt)).join('')}</div>
    <div class="small muted">${esc(tx(c.summary))}</div>
  </div>`;
}

function sourceCardHTML() {
  const c = cur(); const sc = curScene();
  const statusTag = st => `<span class="tag ${st === 'read' ? 'ok' : st === 'conflict' ? 'conflict' : ''}">${esc(t('src_' + st))}</span>`;
  const caseStatus = `<span class="tag ${c.status === 'conflict' ? 'conflict' : c.status === 'checked' ? 'ok' : ''}">${esc(t('st_' + c.status))}</span>`;
  if (!sc) return `<div class="col"><div class="pagebox"><span class="pg">${esc(t('pdfP'))} ${esc(pagesStr(c.pdf))}</span><span class="small">${esc(t('chShort'))} ${c.ch} · ${esc(tx(CHAPTERS[c.ch - 1].title))}</span><span class="small muted">${esc(t('printFromIndex'))}: ${esc(c.print ? tx(c.print) : '—')}</span></div>${caseStatus}</div>`;
  const ids = [...new Set(sc.refs.map(r => r.s))];
  const hl = state.hlClaim != null && sc.claims[state.hlClaim] ? sc.claims[state.hlClaim].s : [];
  return `<div class="col">
    <div class="pagebox"><span class="small muted">${esc(t('bookRef'))}</span><span class="pg">${esc(t('pdfP'))} ${esc(scenePdf(sc))}</span>
      <span class="small">${esc(BOOK.author)}, <em>Fluke</em> · ${esc(t('chShort'))} ${c.ch} (${esc(tx(CHAPTERS[c.ch - 1].title))})</span>
      <details class="small"><summary>${esc(t('printFromIndex'))}</summary><div class="muted">${esc(c.print ? tx(c.print) : '—')}</div><div class="muted">${esc(tx(BOOK.printNote))}</div></details></div>
    <div>${caseStatus}</div>
    <h3>${esc(t('claimsTitle'))}</h3>
    <ul class="claims">${sc.claims.map((cl, i) => `<li><button class="claim ${cl.tag} ${state.hlClaim === i ? 'sel' : ''}" data-action="claim-hl" data-i="${i}" aria-pressed="${state.hlClaim === i}"><span class="tag ${cl.tag}">${esc(t('tag_' + cl.tag))}</span><span class="ct">${esc(tx(cl.t))}</span><span class="small muted">${cl.s.length} ${esc(state.lang === 'tr' ? 'kaynak' : cl.s.length === 1 ? 'source' : 'sources')}${cl.s.includes('book') ? ` · ${esc(t('pdfP'))} ${esc(scenePdf(sc))}` : ''}</span></button></li>`).join('')}</ul>
    <details open><summary><strong>${esc(t('refsTitle'))}</strong> (${ids.length})</summary>
    <ul class="srcs">${ids.map(id => { const s = SOURCES[id]; return `<li class="src ${hl.includes(id) ? 'hl' : ''}"><div>${esc(s.title)}</div><div class="row small">${statusTag(s.status)}${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(t('openLink'))} ↗</a>` : ''}</div></li>`; }).join('')}</ul></details>
  </div>`;
}

function causesHTML(c) {
  const cs = c.causes; if (!cs) return '';
  const NW = 168, NH = 62, CX = 236, RY = 112;
  const pos = id => { const nd = cs.nodes.find(x => x.id === id); return { x: 30 + nd.col * CX, y: 30 + nd.row * RY, nd }; };
  const cols = Math.max(...cs.nodes.map(n => n.col)) + 1, rows = Math.max(...cs.nodes.map(n => n.row)) + 1;
  const W = 60 + (cols - 1) * CX + NW, H = 50 + (rows - 1) * RY + NH;
  const sel = state.edgeId; let edges = '', nodes = '';
  const near = new Set(); if (sel) { const e = cs.edges.find(x => x.id === sel); if (e) { near.add(e.a); near.add(e.b); } }
  cs.edges.forEach(e => {
    const A = pos(e.a), B = pos(e.b); let x1 = A.x + NW, y1 = A.y + NH / 2, x2 = B.x, y2 = B.y + NH / 2;
    if (A.nd.col === B.nd.col) { x1 = A.x + NW / 2; x2 = B.x + NW / 2; y1 = A.y + (B.y > A.y ? NH : 0); y2 = B.y + (B.y > A.y ? 0 : NH); }
    if (B.nd.col < A.nd.col) { x1 = A.x; x2 = B.x + NW; }
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const d = A.nd.col === B.nd.col ? `M${x1},${y1} L${x2},${y2}` : `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`;
    const isSel = sel === e.id; const dim = sel && !isSel ? 'dim' : '';
    const col = e.tag === 'conflict' ? 'var(--warn)' : e.tag === 'assume' ? 'var(--hyp)' : e.tag === 'klaas' ? 'var(--text)' : 'var(--accent)';
    const dash = e.tag === 'assume' ? 'stroke-dasharray="2 4"' : '';
    edges += `<g class="edge-hit ${dim}" tabindex="0" role="button" data-action="edge" data-id="${e.id}" aria-pressed="${isSel}" aria-label="${esc(tx(A.nd.n) + ' → ' + tx(B.nd.n) + ' (' + t('tag_' + e.tag) + ')')}">
      <path d="${d}" fill="none" stroke="transparent" stroke-width="18"/>
      ${isSel ? `<path d="${d}" fill="none" stroke="${col}" stroke-opacity=".25" stroke-width="12"/>` : ''}
      <path class="edge-line" d="${d}" fill="none" stroke="${col}" stroke-width="${isSel ? 3.5 : 2}" ${dash} marker-end="url(#arrC)"/>
      <rect x="${mx - 34}" y="${my - 11}" width="68" height="22" rx="11" fill="var(--panel)" stroke="${col}" stroke-width="${isSel ? 2 : 1}"/>${svgText(mx, my + 4, TAGSHORT[e.tag][state.lang], { anchor: 'middle', size: 11, fill: 'var(--text)', weight: isSel ? 700 : 400 })}</g>`;
  });
  cs.nodes.forEach(nd => {
    const p = pos(nd.id); const lines = wrapLines(tx(nd.n), 23).slice(0, 3); const dim = sel && !near.has(nd.id) ? 'dim' : '';
    const fill = near.has(nd.id) ? 'var(--inset)' : 'var(--panel)';
    const shape = nd.kind === 'chance' ? `<rect x="${p.x}" y="${p.y}" width="${NW}" height="${NH}" rx="28" fill="${fill}" stroke="var(--text2)" stroke-width="1.5"/>`
      : nd.kind === 'decision' ? `<rect x="${p.x}" y="${p.y}" width="${NW}" height="${NH}" rx="4" fill="${fill}" stroke="var(--accent)" stroke-width="1.5"/><rect x="${p.x}" y="${p.y}" width="6" height="${NH}" rx="2" fill="var(--accent)"/>`
        : nd.kind === 'outcome' ? `<rect x="${p.x}" y="${p.y}" width="${NW}" height="${NH}" rx="4" fill="${fill}" stroke="var(--text)" stroke-width="1.5"/><rect x="${p.x + 3}" y="${p.y + 3}" width="${NW - 6}" height="${NH - 6}" rx="2" fill="none" stroke="var(--text)" stroke-width=".8"/>`
          : `<rect x="${p.x}" y="${p.y}" width="${NW}" height="${NH}" rx="4" fill="var(--inset)" stroke="var(--border)" stroke-width="1.5"/>`;
    const act = typeof nd.scene === 'number' ? `role="button" tabindex="0" data-action="goto-scene-tab" data-i="${nd.scene}" style="cursor:pointer"` : '';
    nodes += `<g class="${dim}" ${act} aria-label="${esc(tx(nd.n) + ' — ' + t('k_' + nd.kind))}">${shape}${svgText(p.x + NW / 2, p.y - 5, t('k_' + nd.kind), { anchor: 'middle', size: 10, fill: 'var(--text2)' })}${lines.map((l, j) => svgText(p.x + NW / 2 + (nd.kind === 'decision' ? 3 : 0), p.y + NH / 2 - (lines.length - 1) * 7 + j * 14 + 4, l, { anchor: 'middle', size: 11.5 })).join('')}</g>`;
  });
  const e = cs.edges.find(x => x.id === state.edgeId);
  let detail = `<div class="hint-empty">→ ${esc(t('selectEdge'))}</div>`;
  if (e) {
    const B = cs.nodes.find(x => x.id === e.b);
    detail = `<div class="card edge-card ${e.tag}"><div class="row"><span class="tag ${e.tag}">${esc(t('tag_' + e.tag))}</span><strong class="grow">${esc(tx(cs.nodes.find(x => x.id === e.a).n))} → ${esc(tx(B.n))}</strong><button class="btn ghost small" data-action="edge-clear" aria-label="${esc(t('close'))}">✕</button></div>
      <h4>${esc(t('edgeBasis'))}</h4><div class="prose">${esc(tx(e.why))}</div>
      <p class="small muted">${esc(t('refsTitle'))}: ${e.s.map(s => esc(srcTitle(s))).join(' · ')}</p>
      <p class="small"><strong>${esc(t('timeNote'))}</strong></p>
      <div class="row">${typeof B.scene === 'number' ? `<button class="btn small" data-action="goto-scene-tab" data-i="${B.scene}">${esc(t('goScene'))}</button>` : ''}<button class="btn small on" data-action="ask-edge" data-id="${e.id}">${esc(t('askAssistant'))}</button></div></div>`;
  }
  const z = state.zoom || 1;
  return `<div class="col"><p class="small muted" style="margin:0">${esc(t('causesHelp'))} <strong>${esc(t('timeNote'))}</strong></p>
    <div class="row"><div class="legend"><span>▭ ${esc(t('k_bg'))}</span><span>▌ ${esc(t('k_decision'))}</span><span>⬭ ${esc(t('k_chance'))}</span><span>⧈ ${esc(t('k_outcome'))}</span></div><span class="spacer"></span>
      <div class="seg" role="group" aria-label="Zoom"><button class="btn small" data-action="zoom" data-v="-1" aria-label="−">−</button><button class="btn small" data-action="zoom" data-v="0">${esc(state.lang === 'tr' ? 'Sığdır' : 'Fit')}</button><button class="btn small" data-action="zoom" data-v="1" aria-label="+">+</button></div></div>
    <div class="legend">${['event', 'klaas', 'assume', 'conflict'].map(k => `<span class="tag ${k}">${esc(TAGSHORT[k][state.lang])} = ${esc(t('tag_' + k))}</span>`).join('')}</div>
    <div class="graph-wrap"><svg viewBox="0 0 ${W} ${H}" style="width:${z * 100}%;min-width:${z > 1 ? W * z * 0.6 : 0}px" role="group" aria-label="${esc(t('stCauses'))}"><defs><marker id="arrC" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--text2)"/></marker></defs>${edges}${nodes}</svg></div>
    ${detail}</div>`;
}

function treeHTML(c, bp, list) {
  const shared = c.scenes.slice(0, bp.scene);
  const trunk = shared.length ? `<ol class="trunk">${shared.map(s => `<li class="trunk-node"><span class="ftag">${esc(t('shared'))}</span>${esc(tx(s.date))} · ${esc(trunc(tx(s.place), 40))}</li>`).join('')}</ol>` : `<div class="small muted">${esc(state.lang === 'tr' ? 'Ayrışma ilk sahnede: ortak geçmiş yok.' : 'Divergence at the first scene: no shared history.')}</div>`;
  const branches = list.map(({ b, bpx, label }) => {
    let first = true;
    const steps = branchSteps(b, bpx).map(st => {
      if (st.d === 'same') return `<li class="same"><span class="ftag">${esc(state.lang === 'tr' ? 'Tarihsel olarak aynı' : 'Same as history')}</span>${esc(tx(st.t))}</li>`;
      const cls = ['h']; if (first) cls.push('first'); if (st.aff) cls.push('aff');
      const out = `<li class="${cls.join(' ')}"><span class="ftag">${first ? '◆ ' + esc(t('firstDiv')) + ' · ' : ''}${esc(t('hypLabel'))}${st.aff ? ' · ' + esc(t('affected')) : ''}</span>${esc(tx(st.t))}</li>`;
      first = false; return out;
    }).join('');
    return `<div class="tree-branch"><h5>${esc(label)}</h5><ol class="hsteps">${steps}</ol><div class="tree-end ${b.reconverge ? 're' : 'open'}">${b.reconverge ? '↩ ' + esc(t('reconv')) : '? ' + esc(t('open'))}</div></div>`;
  }).join('');
  return `<div class="tree">${trunk}<div class="fork"><span class="fork-dot" aria-hidden="true">◆</span> ${esc(tx(c.scenes[bp.scene].date))} — ${esc(tx(bp.change))}</div><div class="branches" style="--n:${list.length}">${branches}</div></div>`;
}

function altHTML(c) {
  const bps = c.branchPoints || [];
  if (!bps.length) return `<p class="muted">—</p>`;
  const bp = bps.find(x => x.id === state.bpId) || bps[0];
  const cmp = state.cmp && state.cmp.bp === bp.id ? state.cmp.ids : bp.branches.slice(0, 2).map(b => b.id);
  const chosen = bp.branches.filter(b => cmp.includes(b.id));
  const hist = c.scenes.map((s, i) => `<li class="${i === bp.scene ? 'bpnode' : ''}"><span class="ftag">${i === bp.scene ? '◆ ' + esc(t('bpChoose')) + ' · ' : ''}${esc(t('pdfP'))} ${esc(scenePdf(s))}</span>${esc(tx(s.date))}: ${esc(trunc(tx(s.observed), 90))}</li>`).join('');
  const custom = state.customPreview ? customBranchObj(c) : null;
  const caseExps = state.exps.filter(x => x.caseId === c.id);
  const dsel = state.drafts['cb-scene'] ?? String(state.sceneIdx);
  const f = (k, lbl, ta, extra = '') => `<div><label class="lbl" for="cb-${k}">${esc(lbl)} ${extra}</label>${ta ? `<textarea id="cb-${k}" data-draft="cb-${k}" data-fk="cb-${k}">${esc(state.drafts['cb-' + k] || '')}</textarea>` : `<input type="text" id="cb-${k}" data-draft="cb-${k}" data-fk="cb-${k}" value="${esc(state.drafts['cb-' + k] || '')}">`}</div>`;
  let cmpView = '';
  if (state.expSel.length === 2) {
    const [a, b] = state.expSel.map(id => state.exps.find(x => x.id === id)).filter(Boolean);
    if (a && b) cmpView = `<div class="alt-grid" style="--cols:2;margin-top:8px">${[a, b].map(x => `<div class="card hypc"><h4 style="margin-top:0">${esc(x.branchTitle)} <span class="tag hyp">${esc(tx(x.label))}</span></h4><dl class="kv"><dt>${esc(t('divergeAt'))}</dt><dd>${esc(x.divergence.date)}</dd><dt>${esc(t('changed'))}</dt><dd>${esc(x.changedCondition)}</dd><dt>${esc(t('constants'))}</dt><dd>${esc(x.heldConstant.join(' · ') || '—')}</dd><dt>${esc(t('extra'))}</dt><dd>${esc(x.assumptions.join(' · ') || '—')}</dd><dt>${esc(t('myNote'))}</dt><dd>${esc(x.personalNote || '—')}</dd></dl></div>`).join('')}</div>`;
  }
  const list = chosen.map(b => ({ b, bpx: bp, label: b.id + ' · ' + tx(b.title) }));
  if (custom) list.push({ b: custom.b, bpx: custom.bp, label: '★ ' + tx(custom.b.title) });
  return `<div class="col">
    <div class="row">${bps.map(x => `<button class="btn small ${x.id === bp.id ? 'on' : ''}" data-action="bp" data-id="${x.id}" aria-pressed="${x.id === bp.id}">◆ ${esc(tx(c.scenes[x.scene].date))}</button>`).join('')}</div>
    <div class="question"><span class="small muted">${esc(t('bpQ'))}</span><div class="qtext">${esc(tx(bp.q))}</div><span class="small muted">${esc(t('changed'))}: ${esc(tx(bp.change))}</span></div>
    <div class="row small"><span class="muted">${esc(t('compareHint'))}</span>${bp.branches.map(b => `<label class="row chk" style="gap:4px"><input type="checkbox" data-action="cmp" data-bp="${bp.id}" data-id="${b.id}" ${cmp.includes(b.id) ? 'checked' : ''}> ${esc(b.id)} · ${esc(tx(b.title))}</label>`).join('')}</div>
    <div class="alt-split">
      <div><h4>${esc(t('histFlow'))} <span class="tag event">— ${esc(state.lang === 'tr' ? 'düz çizgi' : 'solid line')}</span></h4><ul class="flow">${hist}</ul></div>
      <div><h4>${esc(t('hypFlow'))} <span class="tag hyp">- - ${esc(t('hypLabel'))}</span></h4>${treeHTML(c, bp, list)}</div>
    </div>
    <div class="alt-grid" style="--cols:${Math.max(1, chosen.length)}">${chosen.map(b => branchCard(c, bp, b)).join('')}</div>
    <details class="inset" ${state.drafts['cb-open'] === '1' ? 'open' : ''} data-action-toggle="cb-open"><summary><strong>★ ${esc(t('customBranch'))}</strong></summary>
      <p class="small muted">${esc(t('customHint'))}</p>
      <div class="col">
        <div><label class="lbl" for="cb-scene">${esc(t('divergeAt'))}</label><select id="cb-scene" data-draft="cb-scene">${c.scenes.map((s, i) => `<option value="${i}" ${String(i) === String(dsel) ? 'selected' : ''}>${i + 1}. ${esc(tx(s.date))}</option>`).join('')}</select></div>
        ${f('title', state.lang === 'tr' ? 'Dal başlığı' : 'Branch title', false)}${f('change', t('condChange'), false)}${f('const', t('constants'), true, t('lines'))}${f('first', t('firstEffect'), true)}
        ${f('amp', t('amp'), true, t('lines'))}${f('lim', t('lim'), true, t('lines'))}${f('extra', t('extra'), true)}${f('why', t('whyUnc'), true)}
        <label class="row small"><input type="checkbox" data-draft-check="cb-re" ${state.drafts['cb-re'] === '1' ? 'checked' : ''}> ${esc(t('reconv'))}</label>
        <div class="row"><button class="btn small" data-action="cb-draft">${esc(t('draftFromAssistant'))}</button><button class="btn small" data-action="cb-preview">${esc(t('previewBranch'))}</button><button class="btn small on" data-action="cb-save">${esc(t('saveExp'))}</button></div>
      </div></details>
    <details class="inset" ${state.drafts['toy-open'] === '1' ? 'open' : ''} data-action-toggle="toy-open"><summary><strong>🎲 ${esc(t('toy'))}</strong></summary>${toyHTML()}</details>
    <div class="inset"><div class="row"><h4 style="margin:0">${esc(t('savedExps'))} (${caseExps.length})</h4><span class="spacer"></span>
      <button class="btn small" data-action="export-exps" ${caseExps.length ? '' : 'disabled'}>⤓ ${esc(t('exportJson'))}</button></div>
      ${caseExps.length ? `<ul class="tight small">${caseExps.map(x => `<li class="row" style="gap:6px"><input type="checkbox" data-action="exp-sel" data-id="${x.id}" ${state.expSel.includes(x.id) ? 'checked' : ''} aria-label="${esc(t('compare'))}"> <span class="grow">${esc(x.branchTitle)} — <span class="muted">${esc(x.divergence.date)} · ${esc(new Date(x.created).toLocaleString(state.lang))}</span></span><button class="btn small" data-action="export-one" data-id="${x.id}">JSON</button><button class="btn small" data-action="del-exp" data-id="${x.id}">${esc(state.armedDelete === x.id ? t('delConfirm') : t('del'))}</button></li>`).join('')}</ul>${state.expSel.length === 2 ? '' : `<p class="small muted">${esc(t('compareTwo'))}</p>`}` : `<p class="small muted">${esc(t('noExps'))}</p>`}
      ${cmpView}</div>
  </div>`;
}

const STEP_KEYS = [['greet', 'g_hello'], ['open', 'g_open'], ['follow', 'g_follow'], ['close', 'g_exit']];
function practiceHTML() {
  const pr = state.practice; const goals = ['g_hello', 'g_open', 'g_follow', 'g_exit']; const sits = ['v_random', 'v_open', 'v_brief', 'v_leaving'];
  const SICON = { friends: '☕', book: '📚', workshop: '🏺' };
  let session = '';
  if (pr.active || pr.ended) {
    const s = SETTINGS[pr.setting]; const steps = pr.steps || {};
    const fbBlock = fb => (pr.fb && fb && fb.length ? `<details class="fbd" ${fb.some(f => f.k === 'tip') ? 'open' : ''}><summary>${esc(state.lang === 'tr' ? 'Geri bildirim' : 'Feedback')} (${fb.length})</summary>${fb.map(f => `<div class="fb ${f.k === 'tip' ? 'tip' : ''}">${f.k === 'tip' ? '💡' : '✓'} ${esc(f.t)}</div>`).join('')}</details>` : '');
    let convo = pr.msgs.map(m => m.who === 'sys' ? `<div class="bubble sys">${esc(m.text)}</div>` : m.who === 'me' ? `<div class="bubble me">${esc(m.text)}</div>` : `<div class="msgrow"><span class="avatar" aria-hidden="true">${esc(s.name[0])}</span><div class="col" style="gap:4px;min-width:0"><div class="bubble them"><strong>${esc(s.name)}:</strong> ${esc(m.text)}</div>${fbBlock(m.fb)}</div></div>`).join('');
    if (pr.compare && pr.cmp) {
      convo += `<div class="two">${pr.cmp.res.map((x, i) => `<div class="card"><div class="small muted">${esc(i ? 'B' : 'A')} · ${esc(t(x.ps.variant))}</div><div class="bubbles" style="margin-top:6px"><div class="bubble me">${esc(pr.cmp.text)}</div><div class="bubble them"><strong>${esc(s.name)}:</strong> ${esc(x.r.reply)}</div>${pr.fb ? x.r.fb.map(f => `<div class="fb ${f.k === 'tip' ? 'tip' : ''}">${esc(f.t)}</div>`).join('') : ''}</div><button class="btn small" style="margin-top:6px" data-action="p-continue" data-i="${i}">${esc(i ? t('pContinueB') : t('pContinueA'))}</button></div>`).join('')}</div><div class="fb tip">${esc(FB[state.lang].compare)}</div>`;
    } else if (pr.compare && !pr.cmp && pr.active) convo += `<div class="bubble sys">${esc(t('pCompareHint'))}</div>`;
    const sitLabel = pr.compare ? (pr.cmpVariants || []).map(v => t(v)).join(' / ') : t(pr.ps.variant);
    session = `<div class="chat-card">
      <div class="chat-head"><span class="avatar big" aria-hidden="true">${esc(s.name[0])}</span><div class="grow"><strong>${esc(s.name)}</strong> <span class="small muted">· ${esc(state.lang === 'tr' ? 'kurgusal karakter' : 'fictional character')}</span><div class="small muted">${SICON[pr.setting]} ${esc(t('set_' + pr.setting))} · ${esc(t('pSituation'))}: ${esc(sitLabel)}${pr.situation === 'v_random' || pr.sitA === 'v_random' || pr.sitB === 'v_random' ? ` (seed ${pr.seed})` : ''}</div></div>
        <label class="row small" style="gap:4px"><input type="checkbox" data-action="p-fb" ${pr.fb ? 'checked' : ''}> ${esc(t('pFeedback'))}</label></div>
      <div class="steps" aria-label="${esc(t('pTried'))}">${STEP_KEYS.map(([k, g]) => `<span class="step ${steps[k] ? 'done' : ''}">${steps[k] ? '✓' : '○'} ${esc(t(g))}</span>`).join('')}</div>
      <div class="bubbles chat-body" aria-live="polite">${convo}</div>
      ${pr.active ? `<div class="chat-compose"><textarea data-draft="ptext" data-fk="ptext" placeholder="${esc(t('pYou'))}" aria-label="${esc(t('pYou'))}">${esc(state.drafts.ptext || '')}</textarea>
      <div class="row"><button class="btn on" data-action="p-say" ${pr.compare && pr.cmp ? 'disabled' : ''}>${esc(t('pSend'))} ➤</button><button class="btn" data-action="p-hint">💡 ${esc(t('pHint'))}</button><span class="spacer"></span><button class="btn ghost" data-action="p-end">${esc(t('pEnd'))}</button><button class="btn ghost" data-action="p-stop">■ ${esc(t('pStop'))}</button></div></div>` : ''}
      ${pr.ended ? reflectHTML() : ''}</div>`;
  }
  const journal = state.journal;
  const counts = goals.map(g => ({ g, n: journal.filter(j => j.tried && j.tried[g]).length }));
  const maxC = Math.max(1, ...counts.map(c => c.n));
  return `<section class="panel"><div class="phead"><h2>◌ ${esc(t('practiceTitle'))}</h2></div><div class="pbody col">
    <p class="prose small muted" style="margin:0">${esc(t('practiceIntro'))}</p>
    ${!pr.active && !pr.ended ? `<h3>1 · ${esc(t('pSetting'))}</h3><div class="setting-grid">${Object.keys(SETTINGS).map(k => `<button class="choice" data-action="p-setting" data-v="${k}" aria-pressed="${pr.setting === k}"><span class="sicon" aria-hidden="true">${SICON[k]}</span><strong>${esc(t('set_' + k))}</strong><div class="small muted" style="margin-top:4px">${esc(tx(SETTINGS[k].detail))}</div></button>`).join('')}</div>
    <h3>2 · ${esc(t('pGoal'))}</h3><div class="row goals">${goals.map(g => `<label class="goal ${pr.goal === g ? 'on' : ''}"><input type="radio" name="pgoal" data-action="p-goal" value="${g}" ${pr.goal === g ? 'checked' : ''}> ${esc(t(g))}</label>`).join('')}</div>
    <input type="text" data-draft="pgoal" data-fk="pgoal" value="${esc(state.drafts.pgoal || '')}" placeholder="${esc(t('pGoalCustom'))}" aria-label="${esc(t('pGoalCustom'))}">
    <h3>3 · ${esc(t('pSituation'))}</h3>
    <label class="row small"><input type="checkbox" data-action="p-compare" ${pr.compare ? 'checked' : ''}> ${esc(t('pCompare'))}</label>
    ${pr.compare ? `<div class="two"><label><span class="lbl">A · ${esc(t('pSituation'))}</span><select data-action="p-sitA">${sits.map(s => `<option value="${s}" ${pr.sitA === s ? 'selected' : ''}>${esc(t(s))}</option>`).join('')}</select></label><label><span class="lbl">B · ${esc(t('pSituation'))}</span><select data-action="p-sitB">${sits.map(s => `<option value="${s}" ${pr.sitB === s ? 'selected' : ''}>${esc(t(s))}</option>`).join('')}</select></label></div>`
      : `<label><span class="lbl">${esc(t('pSituation'))}</span><select data-action="p-sit">${sits.map(s => `<option value="${s}" ${pr.situation === s ? 'selected' : ''}>${esc(t(s))}</option>`).join('')}</select></label>`}
    <div class="row"><button class="btn on big" data-action="p-start">▶ ${esc(t('pStart'))}</button><span class="small muted">🔒 ${esc(t('privacyNote'))}</span></div>` : ''}
    ${session}
    <div class="inset"><h4 style="margin-top:0">${esc(t('pJournal'))}</h4>
      <div class="bars">${counts.map(c => `<div class="barrow"><span class="small">${esc(t(c.g))}</span><span class="bar"><i style="width:${c.n / maxC * 100}%"></i></span><span class="small n">${c.n}</span></div>`).join('')}</div>
      <p class="small muted" style="margin:4px 0 6px">${esc(t('pProgress'))}</p>
      ${journal.length ? journal.slice().reverse().map(j => `<div class="note" style="margin-top:6px"><div class="small muted">${esc(new Date(j.created).toLocaleString(state.lang))} · ${esc(t('set_' + j.setting))} · ${esc(j.goal)}${j.completed ? ' · ' + esc(t('pDone')) : ''}</div><div class="small"><strong>${esc(t('pR1'))}</strong> ${esc(j.r1 || '—')}</div><div class="small"><strong>${esc(t('pR2'))}</strong> ${esc(j.r2 || '—')}</div><div class="small"><strong>${esc(t('pR3'))}</strong> ${esc(j.r3 || '—')}</div><button class="btn small" data-action="j-del" data-id="${j.id}">${esc(state.armedDelete === j.id ? t('delConfirm') : t('del'))}</button></div>`).join('') : `<p class="small muted">${esc(t('pNone'))}</p>`}
      ${journal.length ? `<button class="btn small" data-action="export-journal" style="margin-top:6px">${esc(t('exportJson'))}</button>` : ''}</div>
  </div></section>`;
}

/* yıl sayacı: iki sahne arasında yılı akıt (azaltılmış harekette kapalı) */
function runYearTicker() {
  const el = document.querySelector('.yr-tick'); if (!el) return;
  const to = +el.dataset.to; const from = state.tickFrom; state.tickFrom = null;
  if (from == null || from === to || state.motion === 'reduced') return;
  const t0 = performance.now(), dur = 700;
  const step = now => { const k = Math.min(1, (now - t0) / dur); const e = 1 - Math.pow(1 - k, 3); el.textContent = String(Math.round(from + (to - from) * e)); if (k < 1 && el.isConnected) requestAnimationFrame(step); };
  el.textContent = String(from); requestAnimationFrame(step);
}

/* ---------- ana render ---------- */
function render() {
  const root = $('#app');
  const fk = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.fk : null;
  const selS = fk && 'selectionStart' in document.activeElement ? document.activeElement.selectionStart : null;
  const scrolls = {}; document.querySelectorAll('.pbody').forEach((el, i) => { scrolls[i] = el.scrollTop; }); const cEl = $('#center'); const cTop = cEl ? cEl.scrollTop : 0; const cView = state._lastView;
  document.documentElement.lang = state.lang; document.documentElement.dataset.theme = state.theme;
  const left = state.view === 'atlas' ? catalogHTML() : '';
  let center = '';
  if (state.view === 'atlas') center = stageHTML();
  else if (state.view === 'concepts') center = conceptsHTML();
  else if (state.view === 'practice') center = practiceHTML();
  else center = notesViewHTML();
  root.innerHTML = `<div class="app ${state.motion === 'reduced' ? 'reduce' : ''}">${headerHTML()}
    <div class="main ${left ? '' : 'no-left'}">${left}<main class="center" id="center">${center}</main>${rightHTML()}</div>
    <div class="scrim ${state.drawer ? 'open' : ''}" data-action="drawer" data-v=""></div>
    <nav class="mobilebar" aria-label="${esc(state.lang === 'tr' ? 'Paneller' : 'Panels')}">${state.view === 'atlas' ? `<button class="btn" data-action="drawer" data-v="left">☰ ${esc(t('openCatalog'))}</button><button class="btn" data-action="drawer" data-v="right" data-tab="source">${esc(t('openSources'))}</button>` : ''}<button class="btn" data-action="drawer" data-v="right" data-tab="assistant">${esc(t('openAssistant'))}</button></nav>
    <div id="live" class="sr-only" aria-live="polite"></div></div>`;
  document.querySelectorAll('.pbody').forEach((el, i) => { if (scrolls[i]) el.scrollTop = scrolls[i]; }); const c2 = $('#center'); if (c2 && cView === state.view + state.caseId) c2.scrollTop = cTop; state._lastView = state.view + state.caseId;
  runYearTicker();
  if (fk) { const el = document.querySelector(`[data-fk="${CSS.escape(fk)}"]`); if (el) { el.focus({ preventScroll: true }); if (selS != null && 'setSelectionRange' in el) { try { el.setSelectionRange(selS, selS); } catch (e) { } } } }
  state.animate = false;
}

/* ---------- oynatma ---------- */
let timer = null, lastTick = 0;
function play() { const c = cur(); if (!isPlayable(c)) return; if (state.sceneIdx >= c.scenes.length - 1 && state.elapsed >= sceneMs()) { state.sceneIdx = 0; state.elapsed = 0; state.animate = true; } state.playing = true; lastTick = performance.now(); clearInterval(timer); timer = setInterval(tick, 100); render(); announce(t('livePlaying')); }
function pause() { state.playing = false; clearInterval(timer); timer = null; render(); announce(t('livePaused')); }
function tick() {
  const now = performance.now(); state.elapsed += (now - lastTick) * state.speed; lastTick = now;
  const p = Math.min(1, state.elapsed / sceneMs()); const bar = $('#prog'); if (bar) bar.style.width = (p * 100) + '%';
  if (p >= 1) { const c = cur(); if (state.sceneIdx < c.scenes.length - 1) goScene(state.sceneIdx + 1); else pause(); }
}
function goScene(i) {
  const c = cur(); if (!isPlayable(c)) return;
  const ni = clamp(i, 0, c.scenes.length - 1); if (ni !== state.sceneIdx) state.tickFrom = yearOf(c.scenes[state.sceneIdx].year); state.hlClaim = null;
  state.sceneIdx = ni; state.elapsed = 0; state.know = 'then'; state.animate = true;
  render(); const sc = curScene(); announce(`${t('sceneOf', state.sceneIdx + 1, c.scenes.length)}: ${tx(sc.date)}, ${tx(sc.place)}. ${tx(sc.observed)}`);
}
function openCase(id) {
  const c = byId(id); if (!c) return;
  if (state.playing) { clearInterval(timer); state.playing = false; }
  state.caseId = id; state.sceneIdx = 0; state.elapsed = 0; state.edgeId = null; state.bpId = null; state.cmp = null; state.expSel = []; state.customPreview = false; state.stageTab = 'scene'; state.view = 'atlas'; state.drawer = null; state.animate = true; state.hlClaim = null; state.zoom = 1; state.chOpen[c.ch] = true;
  render();
}

/* ---------- deney kaydı / dışa aktarma ---------- */
function expFromBranch(c, bp, b, note, kind) {
  const sc = c.scenes[bp.scene];
  return {
    id: uid(), created: Date.now(), kind, hypothetical: true,
    label: L('Varsayımsal senaryo', 'Hypothetical scenario'),
    caseId: c.id, caseTitle: tx(c.title), bpId: bp.id, branchId: b.id, branchTitle: tx(b.title),
    divergence: { sceneId: sc.id, date: tx(sc.date), place: tx(sc.place) },
    question: bp.q ? tx(bp.q) : '', changedCondition: tx(bp.change), heldConstant: (b.constants || []).map(tx),
    firstEffect: tx(b.firstEffect), amplifiers: (b.amp || []).map(tx), limiters: (b.lim || []).map(tx), assumptions: [tx(b.extra)].filter(Boolean), whyUncertain: tx(b.why),
    outcome: b.reconverge ? 'reconverges' : 'open', steps: branchSteps(b, bp).map(s => ({ text: tx(s.t), hypothetical: s.d !== 'same' })),
    sharedHistory: c.scenes.slice(0, bp.scene).map(s => ({ date: tx(s.date), place: tx(s.place), sourceRefs: s.refs.map(r => ({ source: SOURCES[r.s].title, pdfPage: r.pdf || null, status: SOURCES[r.s].status })) })),
    sourceRefs: [{ source: SOURCES.book.title, pdfPages: pagesStr(c.pdf), printPages: c.print ? tx(c.print) : null }, ...[...new Set(c.scenes.flatMap(s => s.refs.map(r => r.s)))].filter(x => x !== 'book').map(x => ({ source: SOURCES[x].title, url: SOURCES[x].url || null, status: SOURCES[x].status }))],
    personalNote: note || ''
  };
}
function exportExps(list, name) {
  const doc = { app: 'Fluke Atlas', version: 'html-prototype-1', exportedAt: new Date().toISOString(), label: 'Varsayımsal senaryo / Hypothetical scenario', disclaimer: 'Bu dosyadaki dallar varsayımsaldır; tarihsel olaylar yalnızca sharedHistory ve sourceRefs alanlarındadır. / Branches here are hypothetical; historical events appear only in sharedHistory and sourceRefs.', experiments: list };
  if (Platform.saveFile(name, JSON.stringify(doc, null, 2))) toast(t('exported'), true); else toast(t('saveFail'));
}

/* ---------- olaylar ---------- */
function onClick(e) {
  if (state.settingsOpen && !e.target.closest('.settings-wrap')) { state.settingsOpen = false; if (!e.target.closest('[data-action]')) { render(); return; } }
  const el = e.target.closest('[data-action]'); if (!el) return;
  const a = el.dataset.action, v = el.dataset.v, c = cur();
  if (el.tagName === 'INPUT' || el.tagName === 'SELECT') return; /* change olayında işlenir */
  if (a !== 'note-del' && a !== 'del-exp' && a !== 'j-del') state.armedDelete = null;
  switch (a) {
    case 'view': state.view = v; state.drawer = null; if (v === 'practice') state.chat.mode = 'social'; else if (state.chat.mode === 'social') state.chat.mode = 'case'; if (state.playing) pause(); render(); break;
    case 'settings': state.settingsOpen = !state.settingsOpen; render(); break;
    case 'ch-toggle': { const n = +el.dataset.n; const c0 = cur(); const open = state.chOpen[n] === true || (state.chOpen[n] === undefined && c0 && c0.ch === n); state.chOpen[n] = !open; render(); break; }
    case 'ch-all': CHAPTERS.forEach(ch => { state.chOpen[ch.n] = v === '1'; }); render(); break;
    case 'tour-next': if ((state.tourStep || 0) >= 2) { state.tourDone = true; savePrefs(); } else state.tourStep = (state.tourStep || 0) + 1; render(); break;
    case 'tour-skip': state.tourDone = true; savePrefs(); render(); break;
    case 'tour-restart': state.tourDone = false; state.tourStep = 0; state.settingsOpen = false; state.view = 'atlas'; savePrefs(); render(); break;
    case 'open-source': state.rightTab = 'source'; if (window.innerWidth <= 960) { state.drawer = 'right'; Platform.pushBack(); } render(); break;
    case 'claim-hl': { const i = +el.dataset.i; state.hlClaim = state.hlClaim === i ? null : i; render(); break; }
    case 'edge-clear': state.edgeId = null; render(); break;
    case 'zoom': state.zoom = v === '0' ? 1 : clamp((state.zoom || 1) + (+v) * 0.35, 1, 2.4); render(); break;
    case 'theme': state.theme = v; savePrefs(); render(); break;
    case 'lang': state.lang = v; savePrefs(); render(); break;
    case 'motion': state.motion = state.motion === 'reduced' ? 'normal' : 'reduced'; savePrefs(); render(); break;
    case 'cat-tab': state.catTab = v; render(); break;
    case 'cat-type': state.type = v; render(); break;
    case 'open-case': openCase(el.dataset.id); break;
    case 'drawer': if (v) { state.drawer = v; if (el.dataset.tab) state.rightTab = el.dataset.tab; Platform.pushBack(); } else state.drawer = null; render(); break;
    case 'toggle-play': state.playing ? pause() : play(); break;
    case 'prev': goScene(state.sceneIdx - 1); break;
    case 'next': goScene(state.sceneIdx + 1); break;
    case 'restart': goScene(0); break;
    case 'goto': goScene(+el.dataset.i); break;
    case 'goto-scene-tab': state.stageTab = 'scene'; goScene(+el.dataset.i); break;
    case 'stage-tab': state.stageTab = v; render(); break;
    case 'know': state.know = v; render(); break;
    case 'right-tab': state.rightTab = v; render(); break;
    case 'edge': state.edgeId = el.dataset.id; if (state.playing) { clearInterval(timer); state.playing = false; } render(); break;
    case 'ask-edge': state.edgeId = el.dataset.id; state.rightTab = 'assistant'; state.chat.mode = 'edge'; if (window.innerWidth <= 960) { state.drawer = 'right'; Platform.pushBack(); } sendChat(state.lang === 'tr' ? 'Seçili bağlantının dayanağı ne?' : 'What is the basis of the selected link?'); break;
    case 'bp': state.bpId = el.dataset.id; state.cmp = null; render(); break;
    case 'save-scene-note': { const dk = el.dataset.dk; const sc = curScene(); if (addNote(state.drafts[dk] || '', { type: 'scene', caseId: c.id, sceneId: sc.id }, dk)) render(); break; }
    case 'save-branch-note': { const dk = el.dataset.dk; if (addNote(state.drafts[dk] || '', { type: 'branch', caseId: c.id, bpId: el.dataset.bp, branchId: el.dataset.b }, dk)) render(); break; }
    case 'save-general-note': if (addNote(state.drafts['gnote'] || '', { type: 'general' }, 'gnote')) render(); break;
    case 'note-edit': state.editNote = el.dataset.id; render(); break;
    case 'note-cancel': if (state.editNote) delete state.drafts['edit-' + state.editNote]; state.editNote = null; render(); break;
    case 'note-save-edit': { const n = state.notes.find(x => x.id === el.dataset.id); const dk = 'edit-' + n.id; const txt = state.drafts[dk] ?? n.text; if (!txt.trim()) { toast(t('emptyField')); break; } const old = n.text; n.text = txt; n.updated = Date.now(); if (persist('notes', state.notes)) { delete state.drafts[dk]; state.editNote = null; toast(t('saved'), true); } else { n.text = old; } render(); break; }
    case 'note-del': { const id = el.dataset.id; if (state.armedDelete !== id) { state.armedDelete = id; render(); break; } const before = state.notes; state.notes = state.notes.filter(x => x.id !== id); state.chat.noteCtx = state.chat.noteCtx.filter(x => x !== id); if (!persist('notes', state.notes)) state.notes = before; state.armedDelete = null; render(); break; }
    case 'note-ctx': { const id = el.dataset.id; const i = state.chat.noteCtx.indexOf(id); if (i >= 0) state.chat.noteCtx.splice(i, 1); else state.chat.noteCtx.push(id); render(); break; }
    case 'export-notes': if (Platform.saveFile('fluke-atlas-notlar.json', JSON.stringify({ app: 'Fluke Atlas', exportedAt: new Date().toISOString(), notes: state.notes.map(n => ({ ...n, attachedTo: noteTargetLabel(n) })) }, null, 2))) toast(t('exported'), true); break;
    case 'save-exp': { const bp = c.branchPoints.find(x => x.id === el.dataset.bp); const b = bp.branches.find(x => x.id === el.dataset.b); const ek = el.dataset.ek; const x = expFromBranch(c, bp, b, state.drafts[ek] || '', 'branch'); state.exps.push(x); if (persist('exps', state.exps)) { delete state.drafts[ek]; toast(t('saved'), true); } else state.exps.pop(); render(); break; }
    case 'del-exp': { const id = el.dataset.id; if (state.armedDelete !== id) { state.armedDelete = id; render(); break; } const before = state.exps; state.exps = state.exps.filter(x => x.id !== id); state.expSel = state.expSel.filter(x => x !== id); if (!persist('exps', state.exps)) state.exps = before; state.armedDelete = null; render(); break; }
    case 'export-exps': exportExps(state.exps.filter(x => x.caseId === c.id), `fluke-atlas-senaryolar-${c.id}.json`); break;
    case 'export-one': exportExps(state.exps.filter(x => x.id === el.dataset.id), `fluke-atlas-senaryo-${el.dataset.id}.json`); break;
    case 'cb-preview': state.customPreview = true; if (!customBranchObj(c)) toast(t('emptyField')); render(); break;
    case 'cb-draft': fillCustomDraft(c, state.drafts['cb-change'] || ''); render(); break;
    case 'cb-from-chat': state.stageTab = 'alt'; state.drafts['cb-open'] = '1'; fillCustomDraft(c, state._lastBranchQ || ''); state.view = 'atlas'; render(); break;
    case 'cb-save': { const o = customBranchObj(c); if (!o) { toast(t('emptyField')); break; } const x = expFromBranch(c, o.bp, o.b, state.drafts['cb-note'] || '', 'custom'); state.exps.push(x); if (persist('exps', state.exps)) toast(t('saved'), true); else state.exps.pop(); render(); break; }
    case 'toy-run': runToy(); render(); break;
    case 'ctx-off': { const k = el.dataset.key; if (k.startsWith('note:')) state.chat.noteCtx = state.chat.noteCtx.filter(x => 'note:' + x !== k); else state.chat.off[k] = true; render(); break; }
    case 'ctx-reset': state.chat.off = {}; render(); break;
    case 'send': sendChat(state.drafts['chat'] || ''); break;
    case 'ask': sendChat(el.dataset.q); break;
    case 'concept-tab': state.concept.tab = v; render(); break;
    case 'sens-step': stepSens(); render(); break;
    case 'sens-run': toggleSensRun(); break;
    case 'sens-reset': if (sensTimer) { clearInterval(sensTimer); sensTimer = null; } state.concept.sensRun = false; { const s = state.concept.sens || resetSens(); s.a = [s.x0]; s.b = [s.x0 + s.d]; } render(); break;
    case 'path-pick': { const lvl = +el.dataset.lvl; state.concept.path = state.concept.path.slice(0, lvl); state.concept.path[lvl] = v; render(); break; }
    case 'path-stop': state.concept.pathStopped = true; render(); break;
    case 'path-reset': state.concept.path = []; state.concept.pathStopped = false; render(); break;
    case 'hind-reveal': state.concept.hind = { stage: 1, g1: (state.drafts.h1 || '').trim(), g2: (state.drafts.h2 || '').trim() }; render(); break;
    case 'hind-stop': state.concept.hind.stage = 0; render(); break;
    case 'hind-reset': state.concept.hind = { stage: 0 };['h1', 'h2', 'h3'].forEach(k => delete state.drafts[k]); render(); break;
    case 'p-setting': state.practice.setting = v; render(); break;
    case 'p-start': startPractice(); render(); break;
    case 'p-say': practiceSay(state.drafts.ptext || ''); break;
    case 'p-hint': practiceHint(); break;
    case 'p-end': state.practice.active = false; state.practice.ended = true; render(); break;
    case 'p-stop': state.practice.active = false; state.practice.ended = true; state.practice.msgs.push({ who: 'sys', text: t('pStopped') }); render(); break;
    case 'p-continue': { const pr = state.practice; const x = pr.cmp.res[+el.dataset.i]; pr.compare = false; pr.ps = x.ps; pr.msgs.push({ who: 'me', text: pr.cmp.text }, { who: 'them', text: x.r.reply, fb: x.r.fb }); pr.steps = {}; Object.keys(x.r.flags).forEach(k => { if (x.r.flags[k]) pr.steps[k] = true; }); pr.cmp = null; render(); break; }
    case 'p-save': { const pr = state.practice; const j = { id: uid(), created: Date.now(), setting: pr.setting, goal: (state.drafts.pgoal || '').trim() || t(pr.goal), completed: pr.completed, r1: state.drafts.pr1 || '', r2: state.drafts.pr2 || '', r3: state.drafts.pr3 || '', tried: { ...pr.tried }, transcript: pr.msgs.filter(m => m.who !== 'sys').map(m => ({ who: m.who, text: m.text })) }; state.journal.push(j); if (persist('journal', state.journal)) { exitPractice(); toast(t('saved'), true); } else state.journal.pop(); render(); break; }
    case 'p-exit': exitPractice(); render(); break;
    case 'j-del': { const id = el.dataset.id; if (state.armedDelete !== id) { state.armedDelete = id; render(); break; } const before = state.journal; state.journal = state.journal.filter(x => x.id !== id); if (!persist('journal', state.journal)) state.journal = before; state.armedDelete = null; render(); break; }
    case 'export-journal': if (Platform.saveFile('fluke-atlas-pratik-gunlugu.json', JSON.stringify({ app: 'Fluke Atlas', exportedAt: new Date().toISOString(), journal: state.journal }, null, 2))) toast(t('exported'), true); break;
  }
}
function fillCustomDraft(c, text) {
  const tr = state.lang === 'tr'; const sc = c.scenes[state.sceneIdx];
  const change = text.replace(/[?？]/g, '').replace(/\b(olsaydı|olmasaydı|what if)\b/gi, m => m).trim() || (tr ? `${tx(sc.date)} sahnesindeki tek bir koşul değişir.` : `One condition in the ${tx(sc.date)} scene changes.`);
  state.drafts['cb-scene'] = String(state.sceneIdx);
  state.drafts['cb-change'] = change;
  state.drafts['cb-title'] = state.drafts['cb-title'] || (tr ? 'Taslak dal' : 'Draft branch');
  state.drafts['cb-const'] = c.scenes.slice(0, state.sceneIdx).map(s => tx(s.date) + ': ' + trunc(tx(s.observed), 70)).join('\n') || (tr ? 'Bu sahneden önceki olaylar tarihsel olarak aynı kalır.' : 'Events before this scene stay as recorded.');
  state.drafts['cb-first'] = tr ? '[Varsayım] Değişikliğin ilk etkisi bu sahnedeki aktörlerin kararlarına yansır. Kaynaklar bu etkiyi belirtmez.' : '[Assumption] The change first shows in the decisions of this scene\'s actors. Sources do not state this effect.';
  state.drafts['cb-amp'] = (sc.actors || []).slice(0, 2).map(a => (tr ? `${a} kararını değiştirirse` : `if ${a} decides differently`)).join('\n');
  state.drafts['cb-lim'] = tr ? 'Arka plan koşulları değişmeden kalır\nBaşka aktörlerin bağımsız kararları' : 'Background conditions stay the same\nOther actors\' independent decisions';
  state.drafts['cb-extra'] = tr ? '[Varsayım] Bu dalın tutması için hangi ek koşulun gerektiğini buraya yazın.' : '[Assumption] Write the extra condition this branch needs.';
  state.drafts['cb-why'] = tr ? 'Sonraki adımlar birçok etkileşime bağlıdır; tek bir sonuç türetilemez.' : 'Later steps depend on many interactions; no single outcome follows.';
  state.drafts['cb-open'] = '1'; state.customPreview = true;
}
function onInput(e) {
  const el = e.target;
  if (el.dataset.draft) { state.drafts[el.dataset.draft] = el.value; if (el.dataset.draft === 'catq') { state.q = el.value; render(); } if (el.dataset.draft === 'nq') render(); if (el.dataset.draft === 'chat' && state.chat.provider === 'remote') { const pre = $('.outbound'); if (pre) pre.textContent = JSON.stringify(outboundPayload(el.value), null, 2); } }
  if (el.dataset.action === 'scrub') goScene(+el.value);
  if (el.dataset.action === 'sens-r') { const s = state.concept.sens || resetSens(); s.r = +el.value; s.a = [s.x0]; s.b = [s.x0 + s.d]; render(); }
}
function onChange(e) {
  const el = e.target; const a = el.dataset.action;
  if (el.dataset.draftCheck) { state.drafts[el.dataset.draftCheck] = el.checked ? '1' : '0'; return; }
  if (el.dataset.draft && el.tagName === 'SELECT') { state.drafts[el.dataset.draft] = el.value; return; }
  switch (a) {
    case 'only-playable': state.onlyPlayable = el.checked; render(); break;
    case 'cat-type-sel': state.type = el.value; render(); break;
    case 'mview': state.view = el.value; state.drawer = null; if (el.value === 'practice') state.chat.mode = 'social'; else if (state.chat.mode === 'social') state.chat.mode = 'case'; if (state.playing) pause(); render(); break;
    case 'speed': state.speed = +el.value; break;
    case 'cmp': { const bp = cur().branchPoints.find(x => x.id === el.dataset.bp); let ids = state.cmp && state.cmp.bp === bp.id ? [...state.cmp.ids] : bp.branches.slice(0, 2).map(b => b.id); if (el.checked) { ids.push(el.dataset.id); if (ids.length > 2) ids = ids.slice(-2); } else ids = ids.filter(x => x !== el.dataset.id); state.cmp = { bp: bp.id, ids }; render(); break; }
    case 'exp-sel': { const id = el.dataset.id; if (el.checked) { state.expSel.push(id); if (state.expSel.length > 2) state.expSel = state.expSel.slice(-2); } else state.expSel = state.expSel.filter(x => x !== id); render(); break; }
    case 'chat-mode': state.chat.mode = el.value; render(); break;
    case 'chat-provider': state.chat.provider = el.value; render(); break;
    case 'sens-x0': case 'sens-d': { const s = state.concept.sens || resetSens(); const val = parseFloat(el.value); if (!isNaN(val)) { if (a === 'sens-x0') s.x0 = clamp(val, 0, 1); else s.d = val; } s.a = [s.x0]; s.b = [s.x0 + s.d]; render(); break; }
    case 'p-goal': state.practice.goal = el.value; break;
    case 'p-sit': state.practice.situation = el.value; break;
    case 'p-sitA': state.practice.sitA = el.value; break;
    case 'p-sitB': state.practice.sitB = el.value; break;
    case 'p-compare': state.practice.compare = el.checked; render(); break;
    case 'p-fb': state.practice.fb = el.checked; render(); break;
    case 'p-tried': state.practice.tried[el.dataset.v] = el.checked; break;
  }
}
function onToggle(e) { const d = e.target; if (d.tagName === 'DETAILS' && d.dataset.actionToggle) state.drafts[d.dataset.actionToggle] = d.open ? '1' : '0'; }
function onKey(e) {
  const tag = (e.target.tagName || '').toLowerCase();
  if (e.key === 'Escape' && state.drawer) { state.drawer = null; render(); return; }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('g[role="button"]')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); return; }
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && tag === 'textarea') { if (e.target.dataset.draft === 'chat') { sendChat(e.target.value); return; } if (e.target.dataset.draft === 'ptext') { practiceSay(e.target.value); return; } }
  if (['input', 'textarea', 'select'].includes(tag) || e.target.isContentEditable) return;
  if (state.view !== 'atlas' || !isPlayable(cur())) return;
  if (e.key === ' ' && tag !== 'button') { e.preventDefault(); state.playing ? pause() : play(); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); goScene(state.sceneIdx + 1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); goScene(state.sceneIdx - 1); }
  else if (e.key === 'Home') { e.preventDefault(); goScene(0); }
}

/* ---------- başlat ---------- */
document.addEventListener('click', onClick);
document.addEventListener('input', onInput);
document.addEventListener('change', onChange);
document.addEventListener('toggle', onToggle, true);
document.addEventListener('keydown', onKey);
let lastNarrow = isNarrow(); window.addEventListener('resize', () => { const n = isNarrow(); if (n !== lastNarrow) { lastNarrow = n; render(); } });
Platform.onBack(() => { if (state.drawer) { state.drawer = null; render(); } });
render();
window.__atlas = { state, CASES, coverage, render }; /* test kancası */
})();
