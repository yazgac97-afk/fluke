/* ---------- render: one state → one DOM; drafts, focus and scroll positions survive every render ---------- */
const layoutMode = () => { const w = window.innerWidth; return w < 700 ? 'phone' : w < 1100 ? 'fold' : 'desk'; };
const THEME_COLORS = { tm: { bg: '#FFFFFF', bar: '#131317' }, 'tm-dark': { bg: '#1A1B20', bar: '#131317' }, dark: { bg: '#101419', bar: '#191F27' }, light: { bg: '#EDF2F5', bar: '#E4EBF0' }, contrast: { bg: '#000000', bar: '#000000' }, 'contrast-light': { bg: '#FFFFFF', bar: '#FFFFFF' } };
let lastChrome = null;
function applyTheme() {
  const th = resolvedTheme(); const de = document.documentElement;
  de.dataset.theme = th; de.lang = state.lang; de.dataset.motion = state.motion; de.style.setProperty('--fs', state.fs + 'px');
  if (lastChrome !== th) { lastChrome = th; Platform.setChrome(th.startsWith('contrast') ? (th === 'contrast' ? 'dark' : 'light') : th.startsWith('tm') ? 'dark' : th, THEME_COLORS[th]); const m = $('meta[name="theme-color"]'); if (m) m.setAttribute('content', THEME_COLORS[th].bar); }
}
function centerHTML() {
  if (state.view === 'atlas') return state.coverageFull ? coverageFullHTML() : stageHTML();
  if (state.view === 'concepts') return conceptsHTML();
  if (state.view === 'practice') return practiceHTML();
  return notesViewHTML();
}
let resumeTimer = null, draftTimer = null;
function resumeObj() { return { view: state.view, caseId: state.caseId, sceneIdx: state.sceneIdx, stageTab: state.stageTab, bpId: state.bpId, edgeId: state.edgeId, catTab: state.catTab, coverageFull: state.coverageFull, rightTab: state.rightTab, chOpen: state.chOpen, conceptTab: state.concept.tab, altPane: state.altPane }; }
function saveResumeSoon() { clearTimeout(resumeTimer); resumeTimer = setTimeout(() => Store.set('resume', resumeObj()), 400); }
/* practice text and search are never persisted as drafts */
const PRIVATE_DRAFT = /^(ptext|pr[123]|pgoal|pchat|__search|r-)/;
function draftsToSave() { const o = {}; for (const [k, v] of Object.entries(state.drafts)) { if (!PRIVATE_DRAFT.test(k) && typeof v === 'string' && v.length < 200000) o[k] = v; } return o; }
function saveDraftsSoon() { clearTimeout(draftTimer); draftTimer = setTimeout(flushDrafts, 700); }
function flushDrafts() { clearTimeout(draftTimer); return Store.set('drafts', draftsToSave()); }
function render() {
  const root = $('#app');
  const ae = document.activeElement; const fk = ae && ae.dataset ? ae.dataset.fk : null;
  const selS = fk && ae && 'selectionStart' in ae ? (() => { try { return ae.selectionStart; } catch (e) { return null; } })() : null;
  const scrolls = {}; document.querySelectorAll('[data-scroll-key]').forEach(el => { scrolls[el.dataset.scrollKey] = el.scrollTop; });
  const prevLayout = state.layout; state.layout = layoutMode();
  if (prevLayout !== state.layout && state.drawer === 'inspector' && inspectorMode() !== 'drawer') state.drawer = null;
  applyTheme();
  const catM = catalogMode(), inspM = inspectorMode();
  const cls = ['workspace', 'cat-' + catM, 'insp-' + inspM].join(' ');
  /* v0.3 Trader Math shell: dark sidebar (desk: full, fold: icon rail) + dark top bar + light work area; phone: top bar + 5-tab bottom bar */
  const side = state.layout === 'phone' ? '' : `<aside class="tm-side${sideCollapsed() ? ' rail' : ''}" data-scroll-key="tm-side" aria-label="${esc(t('workspaces'))}">${sideHTML()}</aside>`;
  root.innerHTML = `<div class="app tm-shell layout-${state.layout} view-${state.view}${side ? ' has-side' + (sideCollapsed() ? ' side-rail' : '') : ''}">${side}<div class="tm-main">${toolbarHTML()}${ctxBarHTML()}
    <div class="${cls}" style="--insp-w:${state.inspW}px">${catalogPaneHTML()}<main class="center" id="center" data-scroll-key="center-${state.view}-${state.coverageFull ? 'cv' : state.caseId}" tabindex="-1">${centerHTML()}</main>${inspectorHTML()}</div></div>
    ${bottomBarHTML()}${drawerHTML()}${dialogHTML()}
    <div id="live" class="sr-only" aria-live="polite"></div></div>`;
  document.querySelectorAll('.pbody, .insp-scroll, .drawer-body, .msgs').forEach((el, i) => { el.dataset.scrollKey = el.dataset.scrollKey || (el.className.split(' ')[0] + i); });
  document.querySelectorAll('[data-scroll-key]').forEach(el => { const v = scrolls[el.dataset.scrollKey]; if (v) el.scrollTop = v; });
  runYearTicker();
  if (fk) { const el = document.querySelector(`[data-fk="${CSS.escape(fk)}"]`); if (el) { el.focus({ preventScroll: true }); if (selS != null && 'setSelectionRange' in el) { try { el.setSelectionRange(selS, selS); } catch (e) { } } } }
  else if (state.dialog && !(ae && ae.closest && ae.closest('.dialog'))) { const d = $('.dialog input, .dialog button, .dialog [tabindex]'); if (d) d.focus(); }
  state.animate = false;
  saveResumeSoon();
}
/* year ticker between scenes; replaced by a stable update under reduced motion */
function runYearTicker() {
  const el = document.querySelector('.yr-tick'); if (!el) { state.tickFrom = null; return; }
  const to = +el.dataset.to; const from = state.tickFrom; state.tickFrom = null;
  if (from == null || from === to || state.motion === 'reduced') return;
  const t0 = performance.now(), dur = 700;
  const step = now => { const k = Math.min(1, (now - t0) / dur); const e = 1 - Math.pow(1 - k, 3); el.textContent = String(Math.round(from + (to - from) * e)); if (k < 1 && el.isConnected) requestAnimationFrame(step); };
  el.textContent = String(from); requestAnimationFrame(step);
}
