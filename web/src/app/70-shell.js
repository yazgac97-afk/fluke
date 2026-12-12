/* ---------- shell: toolbar, catalog, coverage, search, settings, dialogs, drawers, bottom bar ---------- */
const VIEWS = [['atlas', 'navAtlas', '◎'], ['concepts', 'navConcepts', '∿'], ['practice', 'navPractice', '◌'], ['notes', 'navNotes', '✎']];
const brandSVG = `<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="none" stroke="var(--accent)" stroke-width="2"/><path d="M4 14 C9 9 13 17 20 10" fill="none" stroke="var(--accent)" stroke-width="2"/><path d="M12 12 C14 15 17 16 20 16" fill="none" stroke="var(--hyp)" stroke-width="2" stroke-dasharray="2 2"/></svg>`;
function themeSelectHTML(id) {
  return `<label class="tsel"><span class="sr-only">${esc(t('themeLbl'))}</span><select id="${id}" data-action="theme-sel" aria-label="${esc(t('themeLbl'))}">${THEMES.map(x => `<option value="${x}" ${state.theme === x ? 'selected' : ''}>${esc(t('theme_' + x))}</option>`).join('')}</select></label>`;
}
const langSeg = () => `<div class="seg" role="group" aria-label="${esc(t('langLbl'))}"><button class="btn small" data-action="lang" data-v="tr" aria-pressed="${state.lang === 'tr'}" lang="tr">TR</button><button class="btn small" data-action="lang" data-v="en" aria-pressed="${state.lang === 'en'}" lang="en">EN</button></div>`;
function inspectorToggles() {
  const open = inspectorMode() !== 'rail' && !(inspectorMode() === 'drawer' && state.drawer !== 'inspector');
  const b = (tab, label) => `<button class="btn tb" data-action="insp-toggle" data-v="${tab}" aria-pressed="${open && state.rightTab === tab}">${esc(label)}</button>`;
  return state.view === 'atlas' ? b('source', t('sources')) + b('assistant', t('assistant')) : b('assistant', t('assistant'));
}
function toolbarHTML() {
  const L0 = state.layout;
  const nav = `<nav class="nav" aria-label="${esc(t('workspaces'))}">${VIEWS.map(([v, k, ic]) => `<button class="navbtn" data-action="view" data-v="${v}" aria-current="${state.view === v ? 'page' : 'false'}"><span aria-hidden="true">${ic}</span> ${esc(t(k))}</button>`).join('')}</nav>`;
  const search = `<button class="btn tb search-btn" data-action="search-open" aria-keyshortcuts="Control+K"><span aria-hidden="true">⌕</span> ${esc(t('searchBtn'))}${L0 === 'desk' ? ' <kbd>Ctrl K</kbd>' : ''}</button>`;
  if (L0 === 'phone') {
    return `<header class="toolbar compact"><span class="brand">${brandSVG}<span class="sr-only">Fluke Atlas</span></span>
      <label class="wsel"><span class="sr-only">${esc(t('workspaces'))}</span><select data-action="mview" aria-label="${esc(t('workspaces'))}">${VIEWS.map(([v, k]) => `<option value="${v}" ${state.view === v ? 'selected' : ''}>${esc(t(k))}</option>`).join('')}</select></label>
      <span class="spacer"></span><button class="btn icon tb" data-action="search-open" aria-label="${esc(t('searchBtn'))}">⌕</button><button class="btn icon tb" data-action="settings-open" aria-label="${esc(t('settings'))}">⚙</button></header>`;
  }
  if (L0 === 'fold') {
    return `<header class="toolbar"><span class="brand">${brandSVG}<span class="brand-name">Fluke Atlas</span></span>${nav}<span class="spacer"></span>${search}
      <div class="menu-wrap"><button class="btn tb" data-action="menu" aria-expanded="${state.dialog === 'menu'}" aria-haspopup="true">${esc(t('menu'))} ▾</button></div></header>`;
  }
  return `<header class="toolbar"><span class="brand">${brandSVG}<span class="brand-name">Fluke Atlas</span></span>${nav}<span class="spacer"></span>
    ${search}${inspectorToggles()}${themeSelectHTML('theme-tb')}${langSeg()}<button class="btn tb" data-action="settings-open">⚙ ${esc(t('settings'))}</button></header>`;
}
function menuHTML() {
  return `<div class="menu-pop" role="menu" aria-label="${esc(t('menu'))}">${inspectorToggles()}<div class="row">${themeSelectHTML('theme-menu')}${langSeg()}</div><button class="btn" data-action="settings-open">⚙ ${esc(t('settings'))}</button></div>`;
}

/* ---------- catalog ---------- */
function catalogFilters() {
  const q = fold(state.q.trim());
  return CASES.filter(c => (state.type === 'all' || c.type === state.type) && (!state.onlyPlayable || isPlayable(c)) &&
    (state.srcFilter === 'all' || c.status === state.srcFilter) && (state.chFilter === 'all' || String(c.ch) === state.chFilter) &&
    (!q || fold([tx(c.title), tx(c.summary), tx(c.place), tx(c.date), (c.people || []).join(' '), (c.concepts || []).map(x => t('cn_' + x)).join(' ')].join(' ')).includes(q)))
    .sort((a, b) => a.ch - b.ch || (a.pdf[0] - b.pdf[0]));
}
function catalogHTML() {
  const types = ['all', 'historical', 'natural', 'thought', 'hypothetical', 'fiction'];
  const statuses = ['all', 'checked', 'conflict', 'book', 'author', 'na'];
  let body = '';
  if (state.catTab === 'cases') {
    const list = catalogFilters(); const filtered = state.q || state.onlyPlayable || state.type !== 'all' || state.srcFilter !== 'all' || state.chFilter !== 'all';
    const curCh = (cur() || {}).ch;
    const groups = CHAPTERS.map(ch => ({ ch, items: list.filter(c => c.ch === ch.n), all: CASES.filter(c => c.ch === ch.n) })).filter(g => g.items.length);
    const html = groups.map(g => {
      const open = filtered || state.chOpen[g.ch.n] === true || (state.chOpen[g.ch.n] === undefined && g.ch.n === curCh);
      const pl = g.all.filter(isPlayable).length;
      return `<li class="ch-group"><button class="ch-head" data-action="ch-toggle" data-n="${g.ch.n}" aria-expanded="${!!open}">
        <span class="chev" aria-hidden="true">${open ? '▾' : '▸'}</span><span class="grow"><span class="ch-no">${g.ch.n}</span> ${esc(tx(g.ch.title))}</span>
        <span class="ch-count" title="${esc(t('playableOfAll'))}">${pl}/${g.all.length}</span></button>
        ${open ? `<ul class="cat-list">${g.items.map(c => {
          const p = isPlayable(c);
          const flags = [c.status === 'conflict' ? `<span class="cflag conflict" title="${esc(t('st_conflict'))}"><span aria-hidden="true">⚠</span></span>` : '', isHist(c) && c.status === 'book' ? `<span class="cflag pend" title="${esc(t('st_book'))}"><span aria-hidden="true">◔</span></span>` : '', c.sensitive ? `<span class="cflag hold" title="${esc(t('hold'))}"><span aria-hidden="true">◐</span></span>` : ''].join('');
          return `<li class="cat-item"><button data-action="open-case" data-id="${c.id}" aria-current="${c.id === state.caseId}">
            <span class="ci-icon ${p ? 'play' : 'inv'}" aria-hidden="true">${p ? '▶' : '○'}</span>
            <span class="ci-body"><span class="cat-title">${esc(tx(c.title))}</span><span class="cat-meta">${esc(tx(c.date) || t('noDate'))} · ${esc(p ? t('playable') : t('inventory'))}</span></span>${flags}
            <span class="sr-only">, ${esc(t('t_' + c.type))}, ${esc(t('st_' + c.status))}${c.sensitive ? ', ' + esc(t('hold')) : ''}</span></button></li>`;
        }).join('')}</ul>` : ''}</li>`;
    }).join('');
    const sel = (act, val, opts, label) => `<label class="fsel"><span class="lbl">${esc(label)}</span><select data-action="${act}" aria-label="${esc(label)}">${opts.map(([v, l]) => `<option value="${v}" ${val === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
    const nf = [state.type !== 'all', state.onlyPlayable, state.srcFilter !== 'all', state.chFilter !== 'all'].filter(Boolean).length;
    const filters = `${sel('cat-type-sel', state.type, types.map(ty => [ty, ty === 'all' ? t('tAll') : t('t_' + ty)]), t('fType'))}
        ${sel('cat-src-sel', state.srcFilter, statuses.map(s => [s, s === 'all' ? t('tAll') : t('st_' + s)]), t('fSource'))}
        ${sel('cat-ch-sel', state.chFilter, [['all', t('tAll')], ...CHAPTERS.map(ch => [String(ch.n), ch.n + ' · ' + tx(ch.title)])], t('fChapter'))}
        <label class="row small chk"><input type="checkbox" data-action="only-playable" ${state.onlyPlayable ? 'checked' : ''}> ${esc(t('onlyPlayable'))}</label>`;
    body = `<div class="col">
      <input type="search" data-draft="catq" data-fk="catq" value="${esc(state.q)}" placeholder="${esc(t('search'))}" aria-label="${esc(t('search'))}">
      ${state.layout === 'phone' ? `<details class="fgroup" ${nf ? 'open' : ''}><summary>${esc(t('filters'))}${nf ? ` (${nf})` : ''}</summary><div class="fgrid">${filters}</div></details>` : `<div class="fgrid">${filters}</div>`}
      <div class="row small"><span class="muted" role="status">${esc(t('resultCount', list.length, CASES.length))}</span><span class="spacer"></span>${filtered ? `<button class="btn small" data-action="cat-clear">${esc(t('clearFilters'))}</button>` : ''}
        <button class="btn small ghost" data-action="ch-all" data-v="1" aria-label="${esc(t('expandAll'))}" title="${esc(t('expandAll'))}">▾▾</button><button class="btn small ghost" data-action="ch-all" data-v="0" aria-label="${esc(t('collapseAll'))}" title="${esc(t('collapseAll'))}">▸▸</button></div>
      <div class="legend small"><span><span class="ci-icon play" aria-hidden="true">▶</span> ${esc(t('playable'))}</span><span><span class="ci-icon inv" aria-hidden="true">○</span> ${esc(t('inventory'))}</span><span><span class="cflag conflict" aria-hidden="true">⚠</span> ${esc(t('st_conflict'))}</span><span><span class="cflag pend" aria-hidden="true">◔</span> ${esc(t('reviewPending'))}</span><span><span class="cflag hold" aria-hidden="true">◐</span> ${esc(t('hold'))}</span></div>
      <ul class="cat-list groups" aria-label="${esc(t('catalog'))}">${html || `<li class="empty small">${esc(t('noResults'))}</li>`}</ul></div>`;
  } else {
    const cv = coverage(); const stat = (n, l, cls = '') => `<div class="kpi ${cls}"><span class="n">${n}</span><span class="l">${esc(l)}</span></div>`;
    body = `<div class="col"><p class="small muted">${esc(t('cvComputed'))}</p>
      <div class="kpis">${stat(`${cv.playable}/${cv.unique}`, t('cvPlayableOf'), 'acc')}${stat(cv.chapters + '/' + cv.chaptersTotal, t('cvChapters'))}${stat(cv.pending, t('cvPending'))}${stat(cv.conflict, t('cvConflict'), 'warn')}</div>
      <button class="btn primary" data-action="coverage-full">${esc(t('cvOpenFull'))} →</button>
      <p class="small muted">${esc(t('cvDefShort'))}</p></div>`;
  }
  return `<div class="seg wide" role="tablist" aria-label="${esc(t('catalog'))}"><button class="btn small" role="tab" data-action="cat-tab" data-v="cases" aria-selected="${state.catTab === 'cases'}" aria-pressed="${state.catTab === 'cases'}">${esc(t('tabCases'))}</button><button class="btn small" role="tab" data-action="cat-tab" data-v="coverage" aria-selected="${state.catTab === 'coverage'}" aria-pressed="${state.catTab === 'coverage'}">${esc(t('tabCoverage'))}</button></div>${body}`;
}

/* ---------- full-width coverage work area ---------- */
function coverageFullHTML() {
  const cv = coverage(); const f = state.drafts;
  const fty = f['cv-type'] || 'all', fch = f['cv-ch'] || 'all', frs = f['cv-reason'] || 'all';
  const rows = CASES.filter(c => !isPlayable(c) || inventoryReasons(c).length).filter(c => (fty === 'all' || c.type === fty) && (fch === 'all' || String(c.ch) === fch) && (frs === 'all' || inventoryReasons(c).includes(frs)));
  const bar = (n, d, cls = '') => `<span class="hbar ${cls}" aria-hidden="true"><i style="width:${d ? (n / d * 100).toFixed(1) : 0}%"></i></span>`;
  const typeRows = Object.keys(cv.byType).map(k => `<tr><th scope="row">${esc(t('t_' + k))}</th><td class="num">${cv.byType[k]}</td><td class="num">${CASES.filter(c => c.type === k && isPlayable(c)).length}</td><td>${bar(cv.byType[k], cv.unique)}</td></tr>`).join('');
  const chRows = CHAPTERS.map(ch => { const cs = CASES.filter(c => c.ch === ch.n); const p = cs.filter(isPlayable).length; return `<tr><th scope="row">${ch.n}</th><td>${esc(tx(ch.title))} <span class="muted small">${esc(t('pdfP'))} ${ch.pdf[0]}–${ch.pdf[1]}</span></td><td class="num">${cs.length}</td><td class="num">${p}</td><td>${bar(p, cs.length, 'acc')}</td></tr>`; }).join('');
  const stRows = ['checked', 'conflict', 'book', 'author'].map(k => `<tr><th scope="row">${esc(t('st_' + k))}</th><td class="num">${cv.byStatus[k] || 0}</td><td>${bar(cv.byStatus[k] || 0, cv.hist, k === 'conflict' ? 'warn' : '')}</td></tr>`).join('');
  const srcRows = Object.keys(cv.srcStatus).map(k => `<tr><th scope="row">${srcBadge(k)}</th><td class="num">${cv.srcStatus[k]}</td></tr>`).join('');
  const sel = (k, opts, label) => `<label class="fsel"><span class="lbl">${esc(label)}</span><select data-draft="${k}" data-fk="${k}" data-rerender="1">${opts.map(([v, l]) => `<option value="${v}" ${(f[k] || 'all') === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  const selC = state.cvSel && byId(state.cvSel);
  const detail = selC ? `<div class="card cv-detail" aria-live="polite"><div class="row"><h3 class="grow">${esc(tx(selC.title))}</h3><button class="btn small ghost" data-action="cv-sel" data-id="" aria-label="${esc(t('close'))}">✕</button></div>
      <dl class="kv"><dt>${esc(t('fType'))}</dt><dd>${esc(t('t_' + selC.type))}</dd><dt>${esc(t('fChapter'))}</dt><dd>${selC.ch} · ${esc(tx(CHAPTERS[selC.ch - 1].title))}</dd><dt>${esc(t('pdfP'))}</dt><dd>${esc(pagesStr(selC.pdf))}</dd><dt>${esc(t('fSource'))}</dt><dd>${esc(t('st_' + selC.status))}</dd>
      <dt>${esc(t('cvWhyInv'))}</dt><dd>${inventoryReasons(selC).map(r => `<span class="tag r-${r}">${esc(t('rs_' + r))}</span>`).join(' ') || '—'}</dd></dl>
      ${selC.pending ? `<p class="small prose">${esc(tx(selC.pending))}</p>` : ''}<button class="btn small" data-action="open-case" data-id="${selC.id}">${esc(t('openRecord'))} →</button></div>` : '';
  const table = state.layout === 'phone'
    ? `<ul class="cardlist">${rows.map(c => `<li><button class="cv-card" data-action="cv-sel" data-id="${c.id}" aria-pressed="${state.cvSel === c.id}"><strong>${esc(tx(c.title))}</strong><span class="small muted">${esc(t('chShort'))} ${c.ch} · ${esc(t('t_' + c.type))}</span><span class="row">${inventoryReasons(c).map(r => `<span class="tag r-${r}">${esc(t('rs_' + r))}</span>`).join('')}</span></button></li>`).join('')}</ul>`
    : `<div class="tblwrap"><table class="tbl"><caption class="sr-only">${esc(t('cvWork'))}</caption><thead><tr><th scope="col">${esc(t('recordCol'))}</th><th scope="col">${esc(t('fChapter'))}</th><th scope="col">${esc(t('fType'))}</th><th scope="col">${esc(t('fSource'))}</th><th scope="col">${esc(t('cvWhyInv'))}</th></tr></thead><tbody>${rows.map(c => `<tr class="${state.cvSel === c.id ? 'sel' : ''}"><td><button class="linkbtn" data-action="cv-sel" data-id="${c.id}">${esc(tx(c.title))}</button></td><td class="num">${c.ch}</td><td>${esc(t('t_' + c.type))}</td><td>${esc(t('st_' + c.status))}</td><td>${inventoryReasons(c).map(r => `<span class="tag r-${r}">${esc(t('rs_' + r))}</span>`).join(' ')}</td></tr>`).join('')}</tbody></table></div>`;
  return `<div class="reading wide col"><section class="panel"><div class="phead"><h2>${esc(t('coverageTitle'))}</h2><span class="spacer"></span><button class="btn small" data-action="coverage-close">✕ ${esc(t('close'))}</button></div>
    <div class="pbody col">
      <p class="small muted">${esc(t('cvComputed'))}</p>
      <div class="kpis">${[[`${cv.playable}/${cv.unique}`, t('cvPlayableOf'), 'acc'], [cv.scenes, t('cvScenes')], [cv.edges, t('cvEdges')], [`${cv.branches}`, t('cvBranches', cv.branchPoints)], [cv.sources, t('cvSources')], [cv.checked, t('cvChecked')], [cv.conflict, t('cvConflict'), 'warn'], [cv.pending, t('cvPending')]].map(([n, l, cls]) => `<div class="kpi ${cls || ''}"><span class="n">${n}</span><span class="l">${esc(l)}</span></div>`).join('')}</div>
      <details class="inset"><summary><strong>${esc(t('cvDefs'))}</strong></summary><ul class="small prose">${['cvD1', 'cvD2', 'cvD3', 'cvD4', 'cvD5', 'cvD6'].map(k => `<li>${esc(t(k, cv))}</li>`).join('')}</ul></details>
      <div class="grid2">
        <div><h3>${esc(t('cvTypeMix'))}</h3><table class="tbl small"><thead><tr><th scope="col">${esc(t('fType'))}</th><th class="num" scope="col">${esc(t('records'))}</th><th class="num" scope="col">▶</th><th scope="col"><span class="sr-only">${esc(t('share'))}</span></th></tr></thead><tbody>${typeRows}</tbody></table></div>
        <div><h3>${esc(t('cvReview'))}</h3><table class="tbl small"><caption class="small muted">${esc(t('cvReviewCap', cv.hist))}</caption><tbody>${stRows}</tbody></table>
          <h3>${esc(t('cvSourcesTitle'))}</h3><table class="tbl small"><caption class="small muted">${esc(t('cvSourcesCap', cv.sources))}</caption><tbody>${srcRows}</tbody></table></div></div>
      <h3>${esc(t('cvByChapter'))}</h3><div class="tblwrap"><table class="tbl small"><thead><tr><th scope="col">#</th><th scope="col">${esc(t('fChapter'))}</th><th class="num" scope="col">${esc(t('records'))}</th><th class="num" scope="col">▶</th><th scope="col"><span class="sr-only">${esc(t('share'))}</span></th></tr></thead><tbody>${chRows}</tbody></table></div>
      <h3>${esc(t('cvWork'))}</h3>
      <div class="fgrid">${sel('cv-type', [['all', t('tAll')], ...Object.keys(cv.byType).map(k => [k, t('t_' + k)])], t('fType'))}${sel('cv-ch', [['all', t('tAll')], ...CHAPTERS.map(ch => [String(ch.n), String(ch.n)])], t('fChapter'))}${sel('cv-reason', [['all', t('tAll')], ...INV_REASONS.map(r => [r, t('rs_' + r)])], t('cvWhyInv'))}</div>
      <div class="small muted" role="status">${esc(t('resultCount', rows.length, CASES.length))}</div>
      ${detail}${table}
      <h3>${esc(t('cvMethod'))}</h3><p class="small prose">${esc(tx(SCAN_METHOD))}</p><p class="small prose muted">${esc(tx(BOOK.printNote))}</p>
      <p class="small muted">${esc(t('cvAuthoring'))}</p>
    </div></section></div>`;
}

/* ---------- intro (3 steps, small, dismissible, replayable from Settings) ---------- */
function tourHTML() {
  if (state.tourDone || state.view !== 'atlas' || state.dialog) return '';
  const steps = [['▶', 'tour1t', 'tour1'], ['◉', 'tour2t', 'tour2'], ['⑂', 'tour3t', 'tour3']];
  const i = state.tourStep || 0; const s = steps[i];
  return `<div class="tour" role="region" aria-label="${esc(t('tourLbl'))}"><span class="tour-ic" aria-hidden="true">${s[0]}</span><div class="grow"><strong>${i + 1}/3 · ${esc(t(s[1]))}</strong><div class="small">${esc(t(s[2]))}</div></div>
    <button class="btn small" data-action="tour-skip">${esc(t('tourSkip'))}</button><button class="btn small primary" data-action="tour-next">${esc(i < 2 ? t('tourNext') : t('tourDone'))}</button></div>`;
}

/* ---------- search (event, person, place, concept, chapter, scene, source) ---------- */
let SEARCH_INDEX = null, SEARCH_LANG = null;
function buildSearchIndex() {
  const ix = []; const people = new Map(), places = new Map(), concepts = new Map();
  CASES.forEach(c => {
    const chp = `${t('chShort')} ${c.ch}`;
    ix.push({ type: 'event', label: tx(c.title), path: `${chp} › ${t('t_' + c.type)}${isPlayable(c) ? '' : ' · ' + t('inventory')}`, kw: [tx(c.summary), tx(c.date), tx(c.place)].join(' '), act: { a: 'open-case', id: c.id } });
    (c.people || []).forEach(p => { if (!people.has(p)) people.set(p, c); });
    String(tx(c.place) || '').split(/[;,]/).map(s => s.trim()).filter(s => s.length > 2).forEach(p => { if (!places.has(p)) places.set(p, c); });
    (c.concepts || []).filter(Boolean).forEach(k => { if (!concepts.has(k)) concepts.set(k, []); concepts.get(k).push(c); });
    (c.scenes || []).forEach((s, i) => {
      ix.push({ type: 'scene', label: `${tx(s.date)} — ${tx(s.place)}`, path: `${tx(c.title)} › ${t('sceneOf', i + 1, c.scenes.length)}`, kw: [tx(s.observed), (s.actors || []).join(' ')].join(' '), act: { a: 'open-scene', id: c.id, i } });
      (s.actors || []).forEach(p => { if (!people.has(p)) people.set(p, c); });
    });
  });
  people.forEach((c, p) => ix.push({ type: 'person', label: p, path: tx(c.title), kw: '', act: { a: 'open-case', id: c.id } }));
  places.forEach((c, p) => ix.push({ type: 'place', label: p, path: tx(c.title), kw: '', act: { a: 'open-case', id: c.id } }));
  concepts.forEach((cs, k) => ix.push({ type: 'concept', label: t('cn_' + k), path: cs.slice(0, 3).map(c => tx(c.title)).join(' · '), kw: k, act: { a: 'open-case', id: cs[0].id } }));
  CHAPTERS.forEach(ch => ix.push({ type: 'chapter', label: `${ch.n}. ${tx(ch.title)}`, path: `${t('pdfP')} ${ch.pdf[0]}–${ch.pdf[1]}`, kw: '', act: { a: 'open-chapter', n: ch.n } }));
  Object.keys(SOURCES).forEach(id => {
    const c = CASES.find(x => (x.scenes || []).some(s => s.refs.some(r => r.s === id))); if (!c) return;
    const i = c.scenes.findIndex(s => s.refs.some(r => r.s === id));
    ix.push({ type: 'source', label: SOURCES[id].title, path: `${tx(c.title)} › ${t('src_' + SOURCES[id].status)}`, kw: SOURCES[id].url || '', act: { a: 'open-scene', id: c.id, i, src: true } });
  });
  ix.forEach(e => { e.fl = fold(e.label); e.fk = fold(e.kw); });
  return ix;
}
function searchResults(q) {
  if (!SEARCH_INDEX || SEARCH_LANG !== state.lang) { SEARCH_INDEX = buildSearchIndex(); SEARCH_LANG = state.lang; }
  const f = fold(q.trim()); if (!f) return [];
  const words = f.split(/\s+/).filter(Boolean);
  return SEARCH_INDEX.map(e => {
    let sc = 0; for (const w of words) { if (e.fl.startsWith(w)) sc += 6; else if (e.fl.includes(' ' + w)) sc += 4; else if (e.fl.includes(w)) sc += 3; else if (e.fk.includes(w)) sc += 1; else return null; }
    return { e, sc: sc + (e.type === 'event' ? 0.5 : 0) };
  }).filter(Boolean).sort((a, b) => b.sc - a.sc).slice(0, 40).map(x => x.e);
}
function searchDialogHTML() {
  const res = searchResults(state.search.q);
  return `<h2 id="dlg-title" class="sr-only">${esc(t('searchBtn'))}</h2>
    <div class="search-box"><span aria-hidden="true">⌕</span><input type="search" id="search-input" data-draft="__search" data-fk="search-input" role="combobox" aria-expanded="${res.length > 0}" aria-controls="search-list" aria-activedescendant="${res.length ? 'sr-' + state.search.sel : ''}" value="${esc(state.search.q)}" placeholder="${esc(t('searchPh'))}" aria-label="${esc(t('searchBtn'))}" autocomplete="off"><button class="btn small" data-action="dialog-close">${esc(t('close'))}</button></div>
    <div class="small muted" role="status">${state.search.q.trim() ? esc(t('resultCount', res.length, res.length)) : esc(t('searchHelp'))}</div>
    <ul class="search-list" id="search-list" role="listbox" aria-label="${esc(t('searchResults'))}">${res.map((e, i) => `<li role="option" id="sr-${i}" aria-selected="${i === state.search.sel}"><button data-action="search-go" data-i="${i}" tabindex="-1"><span class="stype st-${e.type}">${esc(t('sty_' + e.type))}</span><span class="grow"><span class="slabel">${esc(e.label)}</span><span class="spath small muted">${esc(e.path)}</span></span></button></li>`).join('')}</ul>`;
}

/* ---------- settings ---------- */
function settingsHTML() {
  const r = state.remote || {}; const info = Platform.info();
  const radio = (name, val, cur0, label) => `<label class="radio"><input type="radio" name="${name}" value="${val}" data-action="${name}" ${cur0 === val ? 'checked' : ''}> ${esc(label)}</label>`;
  const where = Platform.kind === 'windows' ? (info.dataDir || '') : Platform.kind === 'android' ? t('whereAndroid') : t('whereWeb');
  return `<h2 id="dlg-title">${esc(t('settings'))}</h2>
    <section class="sset"><h3>${esc(t('setLook'))}</h3>
      <fieldset><legend>${esc(t('themeLbl'))}</legend><div class="radios">${THEMES.map(x => radio('set-theme', x, state.theme, t('theme_' + x))).join('')}</div><p class="small muted">${esc(t('themeSystemNote'))}</p></fieldset>
      <fieldset><legend>${esc(t('langLbl'))}</legend><div class="radios">${radio('set-lang', 'tr', state.lang, 'Türkçe')}${radio('set-lang', 'en', state.lang, 'English')}</div></fieldset>
      <fieldset><legend>${esc(t('motionLbl'))}</legend><div class="radios">${radio('set-motion', 'system', state.motionExplicit ? '' : 'system', t('motionSystem'))}${radio('set-motion', 'normal', state.motionExplicit ? state.motion : '', t('motionNormal'))}${radio('set-motion', 'reduced', state.motionExplicit ? state.motion : '', t('motionReduced'))}</div></fieldset>
      <button class="btn small" data-action="tour-restart">${esc(t('tourReplay'))}</button></section>
    <section class="sset" id="set-assistant"><h3>${esc(t('setAssistant'))}</h3>
      <p class="small">${esc(t('remoteExplain'))}</p>
      <label class="lbl" for="rurl">${esc(t('remoteUrl'))}</label><input type="text" id="rurl" inputmode="url" data-draft="r-url" data-fk="rurl" value="${esc(state.drafts['r-url'] ?? r.url ?? '')}" placeholder="https://…/api/assistant" spellcheck="false">
      <label class="row small chk"><input type="checkbox" data-draft-check="r-enabled" ${(state.drafts['r-enabled'] ?? (r.enabled ? '1' : '0')) === '1' ? 'checked' : ''}> ${esc(t('remoteEnable'))}</label>
      <label class="row small chk"><input type="checkbox" data-draft-check="r-practice" ${(state.drafts['r-practice'] ?? (r.practice ? '1' : '0')) === '1' ? 'checked' : ''}> ${esc(t('remotePractice'))}</label>
      <div class="row"><button class="btn small primary" data-action="remote-save">${esc(t('save'))}</button><span class="small muted">${esc(t('remoteKeyNote'))}</span></div></section>
    <section class="sset"><h3>${esc(t('setData'))}</h3>
      <p class="small">${esc(t('dataWhere'))}: <code>${esc(where)}</code></p>
      <p class="small muted">${esc(t('dataPrivacy'))}</p>
      <div class="row"><button class="btn small" data-action="export-transfer">${esc(t('exportData'))}</button><button class="btn small" data-action="import-open">${esc(t('importData'))}</button></div>
      <details class="small"><summary>${esc(t('transferWhat'))}</summary><p class="prose">${esc(t('transferWhatBody'))}</p></details></section>
    <section class="sset"><h3>${esc(t('setAbout'))}</h3><p class="small">Fluke Atlas ${esc(APP_VERSION)} · ${esc(t('plat_' + Platform.kind))}${info.version ? ' · shell ' + esc(info.version) : ''}</p><p class="small muted">${esc(t('aboutBook'))}</p><p class="small muted">${esc(t('keyHelp'))}</p></section>
    <div class="row dlg-actions"><span class="spacer"></span><button class="btn primary" data-action="dialog-close">${esc(t('close'))}</button></div>`;
}

/* ---------- import preview ---------- */
function importPreviewHTML() {
  const p = state.importPreview; if (!p) return '';
  if (p.error) return `<h2 id="dlg-title">${esc(t('importTitle'))}</h2><p class="msg err" role="alert">${esc(t('importErr_' + p.error))}</p><p class="small muted">${esc(t('importNothingChanged'))}</p><div class="row dlg-actions"><span class="spacer"></span><button class="btn primary" data-action="dialog-close">${esc(t('close'))}</button></div>`;
  const row = k => `<tr><th scope="row">${esc(t('imp_' + k))}</th><td class="num">${p.counts[k].incoming}</td><td class="num">${p.counts[k].new}</td><td class="num">${p.counts[k].same}</td><td class="num">${p.counts[k].collide}</td></tr>`;
  return `<h2 id="dlg-title">${esc(t('importTitle'))}</h2><p class="small">${esc(p.name)} · ${esc(t('importFrom', p.meta.platform || '?', p.meta.exportedAt || '?'))}</p>
    <table class="tbl small"><thead><tr><th scope="col"></th><th class="num" scope="col">${esc(t('impIncoming'))}</th><th class="num" scope="col">${esc(t('impNew'))}</th><th class="num" scope="col">${esc(t('impSame'))}</th><th class="num" scope="col">${esc(t('impCollide'))}</th></tr></thead><tbody>${['notes', 'exps', 'journal'].map(row).join('')}</tbody></table>
    ${p.skipped ? `<p class="small warnline">${esc(t('impSkipped', p.skipped))}</p>` : ''}
    <fieldset><legend class="small">${esc(t('impCollideQ'))}</legend><label class="radio small"><input type="radio" name="imp-mode" value="keep" data-action="imp-mode" ${p.mode === 'keep' ? 'checked' : ''}> ${esc(t('impKeep'))}</label><label class="radio small"><input type="radio" name="imp-mode" value="copy" data-action="imp-mode" ${p.mode === 'copy' ? 'checked' : ''}> ${esc(t('impCopy'))}</label></fieldset>
    <p class="small muted">${esc(t('impSafe'))}</p>
    <div class="row dlg-actions"><button class="btn" data-action="dialog-close">${esc(t('cancel'))}</button><span class="spacer"></span><button class="btn primary" data-action="import-apply">${esc(t('impApply'))}</button></div>`;
}

/* ---------- scene list (alternative to scrubbing) ---------- */
function sceneListHTML() {
  const c = cur(); if (!isPlayable(c)) return '';
  return `<h2 id="dlg-title">${esc(t('sceneList'))} — ${esc(tx(c.title))}</h2><ol class="scene-list">${c.scenes.map((s, i) => `<li><button data-action="scene-pick" data-i="${i}" aria-current="${i === state.sceneIdx}"><span class="sl-n">${i + 1}</span><span class="grow"><strong>${esc(tx(s.date))}</strong>${s.dateNote ? ` <span class="tag ${s.dateNote === 'disputed' ? 'conflict' : 'approx'}">${esc(t('date_' + s.dateNote))}</span>` : ''}<span class="small muted"> · ${esc(tx(s.place))}</span>${s.decision ? ` <span class="small">◆ ${esc(t('decisionPoint'))}</span>` : ''}</span></button></li>`).join('')}</ol>
    <div class="row dlg-actions"><span class="spacer"></span><button class="btn" data-action="dialog-close">${esc(t('close'))}</button></div>`;
}

/* ---------- dialog host ---------- */
function openDialog(name) { state.dialog = name; state._dlgReturn = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.fk || null : null; Platform.pushBack(); render(); }
function dialogHTML() {
  const d = state.dialog; if (!d) return '';
  if (d === 'menu') return `<div class="scrim light" data-action="dialog-close"></div>${menuHTML()}`;
  const body = d === 'search' ? searchDialogHTML() : d === 'settings' ? settingsHTML() : d === 'import' ? importPreviewHTML() : d === 'remote' ? remotePreviewHTML() : d === 'scenes' ? sceneListHTML() : '';
  return `<div class="scrim" data-action="dialog-close"></div><div class="dialog dlg-${d}" role="dialog" aria-modal="true" aria-labelledby="dlg-title"><div class="dlg-body">${body}</div></div>`;
}

/* ---------- panes, drawers, rails ---------- */
function catalogMode() { if (state.view !== 'atlas' || state.coverageFull) return 'none'; if (state.layout === 'desk') return state.catCollapsed ? 'rail' : 'pane'; return 'drawer'; }
function inspectorMode() {
  if (state.layout === 'phone') return 'drawer';
  const w = window.innerWidth; const cat = catalogMode(); const catW = cat === 'pane' ? 256 + 12 : cat === 'rail' ? 44 + 12 : 0;
  /* keep the scene dominant: when the centre would drop below a readable width the inspector becomes a drawer */
  if (w - catW - state.inspW - 36 < (state.layout === 'fold' ? 520 : 600)) return 'drawer';
  return state.inspCollapsed ? 'rail' : 'pane';
}
function inspectorTabs() {
  const showSource = state.view === 'atlas' && !state.coverageFull;
  const tab = showSource ? state.rightTab : 'assistant';
  return { showSource, tab };
}
function inspectorBody() {
  const { showSource, tab } = inspectorTabs();
  return `<div class="tabs insp-tabs" role="tablist" aria-label="${esc(t('inspector'))}">${showSource ? `<button class="tab" role="tab" aria-selected="${tab === 'source'}" data-action="right-tab" data-v="source">${esc(t('sourceCard'))}</button>` : ''}<button class="tab" role="tab" aria-selected="${tab === 'assistant'}" data-action="right-tab" data-v="assistant">${esc(t('assistant'))}</button></div>
    <div class="insp-scroll" role="tabpanel">${tab === 'source' ? sourceCardHTML() : assistantHTML()}</div>`;
}
function inspectorHTML() {
  const m = inspectorMode();
  if (m === 'rail') return `<aside class="rail right" aria-label="${esc(t('inspector'))}"><button class="btn icon" data-action="insp-expand" aria-label="${esc(t('expandPanel'))}" title="${esc(t('expandPanel'))}">⟨</button>${state.view === 'atlas' ? `<button class="btn icon vlabel" data-action="insp-toggle" data-v="source">${esc(t('sources'))}</button>` : ''}<button class="btn icon vlabel" data-action="insp-toggle" data-v="assistant">${esc(t('assistant'))}</button></aside>`;
  if (m === 'drawer') return '';
  return `<div class="resizer" role="separator" aria-orientation="vertical" aria-label="${esc(t('resizePanel'))}" aria-valuemin="300" aria-valuemax="520" aria-valuenow="${state.inspW}" tabindex="0" data-resizer="1"></div>
    <aside class="panel inspector" aria-label="${esc(t('inspector'))}"><div class="insp-head"><span class="spacer"></span><button class="btn small ghost" data-action="insp-collapse" aria-label="${esc(t('collapsePanel'))}" title="${esc(t('collapsePanel'))}">⟩</button></div>${inspectorBody()}</aside>`;
}
function catalogPaneHTML() {
  const m = catalogMode();
  if (m === 'rail') return `<aside class="rail left" aria-label="${esc(t('catalog'))}"><button class="btn icon" data-action="cat-expand" aria-label="${esc(t('expandPanel'))}" title="${esc(t('expandPanel'))}">⟩</button><button class="btn icon vlabel" data-action="cat-expand">${esc(t('catalog'))}</button></aside>`;
  if (m !== 'pane') return '';
  return `<aside class="panel catalog" aria-label="${esc(t('catalog'))}"><div class="phead"><h2>${esc(t('catalog'))}</h2><span class="spacer"></span><button class="btn small ghost" data-action="cat-collapse" aria-label="${esc(t('collapsePanel'))}" title="${esc(t('collapsePanel'))}">⟨</button></div><div class="pbody">${catalogHTML()}</div></aside>`;
}
function drawerHTML() {
  const d = state.drawer; if (!d) return '';
  let title = '', body = '', primary = '';
  if (d === 'catalog') { title = t('catalog'); body = catalogHTML(); primary = `<button class="btn primary" data-action="drawer" data-v="">${esc(t('done'))}</button>`; }
  else if (d === 'inspector') { const { tab } = inspectorTabs(); title = tab === 'source' ? t('sourceCard') : t('assistant'); return `<div class="scrim" data-action="drawer" data-v=""></div><aside class="drawer right" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="drawer-head"><h2>${esc(title)}</h2><span class="spacer"></span><button class="btn" data-action="drawer" data-v="" aria-label="${esc(t('close'))}">✕ ${esc(t('close'))}</button></div><div class="drawer-insp">${inspectorBody()}</div></aside>`; }
  else if (d === 'journal') { title = t('pJournal'); body = journalHTML(); primary = `<button class="btn primary" data-action="drawer" data-v="">${esc(t('done'))}</button>`; }
  return `<div class="scrim" data-action="drawer" data-v=""></div><aside class="drawer ${d === 'catalog' ? 'left' : 'right'}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="drawer-head"><h2>${esc(title)}</h2><span class="spacer"></span><button class="btn" data-action="drawer" data-v="" aria-label="${esc(t('close'))}">✕ ${esc(t('close'))}</button></div><div class="drawer-body">${body}</div>${primary ? `<div class="drawer-foot">${primary}</div>` : ''}</aside>`;
}
/* fold / tablet: labeled controls for the panels that became drawers */
function ctxBarHTML() {
  if (state.layout === 'phone') return '';
  const items = [];
  if (catalogMode() === 'drawer') items.push(`<button class="btn small" data-action="drawer" data-v="catalog">☰ ${esc(t('catalog'))}</button>`);
  if (inspectorMode() === 'drawer') { if (state.view === 'atlas' && !state.coverageFull) items.push(`<button class="btn small" data-action="insp-open" data-v="source">◉ ${esc(t('sourceCard'))}</button>`); items.push(`<button class="btn small" data-action="insp-open" data-v="assistant">◆ ${esc(t('assistant'))}</button>`); }
  if (state.view === 'practice') items.push(`<button class="btn small" data-action="drawer" data-v="journal">▤ ${esc(t('pJournal'))}</button>`);
  return items.length ? `<nav class="ctxbar" aria-label="${esc(t('panels'))}">${items.join('')}</nav>` : '';
}
function bottomBarHTML() {
  if (state.layout !== 'phone') return '';
  const b = (act, v, ic, label, extra = '') => `<button class="bb" data-action="${act}" data-v="${v}" ${extra}><span aria-hidden="true">${ic}</span><span>${esc(label)}</span></button>`;
  let items = '';
  if (state.view === 'atlas') items = b('drawer', 'catalog', '☰', t('catalog')) + (isPlayable(cur()) ? b('dialog', 'scenes', '≡', t('scenesShort')) : '') + b('insp-open', 'source', '◉', t('sources')) + b('insp-open', 'assistant', '◆', t('assistant'));
  else if (state.view === 'practice') items = b('drawer', 'journal', '▤', t('pJournalShort')) + b('insp-open', 'assistant', '◆', t('assistant'));
  else if (state.view === 'notes') items = b('focus', 'gn', '+', t('newNote')) + b('insp-open', 'assistant', '◆', t('assistant'));
  else items = ['sens', 'path', 'hind'].map(k => b('concept-tab', k, k === 'sens' ? '∿' : k === 'path' ? '⑂' : '⟲', t('cs_' + k))).join('') + b('insp-open', 'assistant', '◆', t('assistant'));
  return `<nav class="bottombar" aria-label="${esc(t('panels'))}">${items}</nav>`;
}
