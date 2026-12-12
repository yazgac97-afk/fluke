/* ---------- Atlas: case heading, scene player, timeline, evidence, causes, alternatives ---------- */
function sceneMs() { return 9000; }
const yearOf = y => (typeof y === 'number' && y >= 1000 && y <= 2100 ? Math.floor(y) : null);
const dateNoteOf = s => s.dateNote || (/(^|\s)(c\.|ca\.|~|yaklaşık|approx)/i.test(tx(s.date)) ? 'approx' : null);
const statusChip = c => c.status === 'conflict' ? `<span class="tag conflict"><span aria-hidden="true">⚠</span> ${esc(t('st_conflict'))}</span>`
  : c.status === 'checked' ? `<span class="tag reviewed"><span aria-hidden="true">✓</span> ${esc(t('st_checked'))}</span>`
    : c.status === 'book' ? `<span class="tag pending"><span aria-hidden="true">◔</span> ${esc(t('st_book'))}</span>` : `<span class="tag">${esc(t('st_' + c.status))}</span>`;

function caseHeadHTML(c) {
  return `<header class="case-head"><h1>${esc(tx(c.title))}</h1>
    <div class="case-meta"><span>${esc(tx(c.date) || t('noDate'))}</span><span aria-hidden="true">·</span><span>${esc(trunc(tx(c.place) || '', 80))}</span><span aria-hidden="true">·</span><span>${esc(t('chShort'))} ${c.ch}</span><span aria-hidden="true">·</span><span>${esc(t('t_' + c.type))}</span>${statusChip(c)}${c.sensitive ? `<span class="tag hold"><span aria-hidden="true">◐</span> ${esc(t('hold'))}</span>` : ''}</div></header>`;
}
function inventoryHTML(c) {
  const dk = 'case-note-' + c.id;
  const notes = state.notes.filter(nt => nt.target && nt.target.caseId === c.id);
  return `<div class="atlas col">${caseHeadHTML(c)}<section class="panel"><div class="pbody col">
    <p class="tag inv" style="align-self:flex-start"><span aria-hidden="true">○</span> ${esc(t('invRecord'))}</p>
    <dl class="kv"><dt>${esc(t('fType'))}</dt><dd>${esc(t('t_' + c.type))}</dd>
    <dt>${esc(t('fChapter'))}</dt><dd>${c.ch} · ${esc(tx(CHAPTERS[c.ch - 1].title))}</dd>
    <dt>${esc(t('pdfP'))}</dt><dd>${esc(pagesStr(c.pdf))}</dd><dt>${esc(t('printP'))}</dt><dd>${esc(c.print ? tx(c.print) : '—')} ${c.print ? `<span class="small muted">(${esc(t('caseLevel'))})</span>` : ''}</dd>
    <dt>${esc(t('datePeriod'))}</dt><dd>${esc(tx(c.date) || t('noDate'))}</dd><dt>${esc(t('placeLbl'))}</dt><dd>${esc(tx(c.place) || '—')}</dd>
    <dt>${esc(t('fSource'))}</dt><dd>${statusChip(c)}</dd>
    <dt>${esc(t('cvWhyInv'))}</dt><dd>${inventoryReasons(c).map(r => `<span class="tag r-${r}">${esc(t('rs_' + r))}</span>`).join(' ') || '—'}</dd></dl>
    <div class="prose">${esc(tx(c.summary))}</div>
    ${c.sensitive ? `<p class="small hold-note">${esc(t('holdNote'))}</p>` : ''}
    <div class="inset"><h4>${esc(t('pendingWork'))}</h4><div class="small prose">${esc(tx(c.pending) || '—')}</div></div>
    <div class="inset"><label class="lbl" for="cn">${esc(t('caseNote'))}</label><div class="row small mb4">${attachChip(dk, { type: 'case', caseId: c.id })}</div><textarea id="cn" data-draft="${dk}" data-fk="${dk}" placeholder="${esc(t('notePh'))}">${esc(state.drafts[dk] || '')}</textarea>
      <div class="row mt8"><button class="btn small primary" data-action="save-case-note" data-dk="${dk}">${esc(t('saveNote'))}</button></div>${notes.map(n => noteItemHTML(n)).join('')}</div>
  </div></section></div>`;
}

function stageHTML() {
  const c = cur();
  if (!isPlayable(c)) return inventoryHTML(c);
  const sc = curScene(), n = c.scenes.length;
  const tabs = [['scene', 'tabSceneNotes', '✎'], ['causes', 'stCauses', '→'], ['alt', 'stAlt', '⑂']];
  const content = state.stageTab === 'scene' ? sceneNotesHTML(c, sc) : state.stageTab === 'causes' ? causesHTML(c) : altHTML(c);
  const yr = yearOf(sc.year); const dn = dateNoteOf(sc);
  const anim = state.animate && state.motion !== 'reduced' ? 'anim' : '';
  const disputed = sc.claims.map((cl, i) => ({ cl, i })).filter(x => x.cl.tag === 'conflict');
  const rep = sc.visual && sc.visual.schematic ? t('schematic') : t('rep');
  return `<div class="atlas col">${caseHeadHTML(c)}
    <section class="stage-card panel" aria-label="${esc(t('scenePlayer'))}">
      <div class="stage-visual ${anim}">
        <div class="vis-svg ${anim ? 'scene-in' : ''}">${visualSVG(sc.visual, sc)}</div>
        <div class="scene-head">${yr ? `<span class="scene-year ${state.motion !== 'reduced' ? 'yr-tick' : ''}" data-to="${yr}">${yr}</span>` : ''}
          <span class="scene-date">${esc(tx(sc.date))}${dn ? ` <span class="tag ${dn === 'disputed' ? 'conflict' : 'approx'}">${esc(t('date_' + dn))}</span>` : ''}</span><span class="scene-place">${esc(tx(sc.place))}</span>
          <span class="chips"><span class="chipx">${esc(t('sceneOf', state.sceneIdx + 1, n))}</span>${sc.decision ? `<span class="chipx dec"><span aria-hidden="true">◆</span> ${esc(t('decisionPoint'))}</span>` : ''}</span></div>
        <span class="rep-badge" title="${esc(t('repHelp'))}">${esc(rep)}</span>
      </div>
      <div class="progress" aria-hidden="true"><i id="prog" style="width:${Math.min(100, state.elapsed / sceneMs() * 100)}%"></i></div>
      <div class="controls" role="toolbar" aria-label="${esc(t('playback'))}">
        <button class="btn icon" data-action="restart" aria-label="${esc(t('restart'))}" title="${esc(t('restart'))} (Home)">⏮</button>
        <button class="btn icon" data-action="prev" aria-label="${esc(t('prev'))}" title="${esc(t('prev'))} (←)" ${state.sceneIdx === 0 ? 'disabled' : ''}>◀</button>
        <button class="btn primary playbtn" data-action="toggle-play" aria-label="${esc(state.playing ? t('pause') : t('play'))}" data-fk="playbtn" title="${esc(t('play'))} / ${esc(t('pause'))} (Space)">${state.playing ? '⏸ ' + esc(t('pause')) : '▶ ' + esc(t('play'))}</button>
        <button class="btn" data-action="next" aria-label="${esc(t('next'))}" title="${esc(t('next'))} (→)" ${state.sceneIdx === n - 1 ? 'disabled' : ''}>${esc(t('next'))} ▶</button>
        <label class="row small speed">${esc(t('speed'))}<select data-action="speed" aria-label="${esc(t('speed'))}">${[0.5, 0.75, 1, 1.5, 2].map(s => `<option value="${s}" ${state.speed === s ? 'selected' : ''}>${s}×</option>`).join('')}</select></label>
        <button class="btn small" data-action="dialog" data-v="scenes">≡ ${esc(t('sceneList'))}</button>
        <button class="btn small srcbtn" data-action="open-source"><span aria-hidden="true">📖</span> ${esc(t('pdfP'))} ${esc(scenePdf(sc))}<span class="sr-only"> · ${esc(t('sourceCard'))}</span></button>
        <span class="spacer"></span><span class="small muted status" aria-hidden="true">${state.playing ? '● ' + esc(t('livePlaying')) : esc(t('livePaused'))}</span>
      </div>
      ${timelineHTML(c)}
      <div class="narrative">
        <div class="obs"><h2 class="h4">${esc(t('observed'))}</h2><div class="prose lead">${esc(tx(sc.observed))}</div>${sc.actors && sc.actors.length ? `<p class="small muted mt4">${esc(t('actors'))}: ${esc(sc.actors.join(', '))}</p>` : ''}</div>
        <div class="know"><div class="know-toggle seg" role="group" aria-label="${esc(t('knowSwitch'))}">
          <button class="btn small" data-action="know" data-v="then" aria-pressed="${state.know === 'then'}">${esc(t('knewThen'))}</button>
          <button class="btn small" data-action="know" data-v="now" aria-pressed="${state.know === 'now'}">${esc(t('knowNow'))}</button></div>
          <div class="knowbox ${state.know}" aria-live="polite"><span class="kb-lbl">${esc(state.know === 'then' ? t('kbThen') : t('kbNow'))}</span>${esc(tx(state.know === 'then' ? sc.then : sc.now))}</div>
          <div class="src-entry"><button class="linkbtn" data-action="open-source"><span aria-hidden="true">📖</span> ${esc(t('pdfP'))} ${esc(scenePdf(sc))} · ${esc(t('sourceCard'))} →</button>
            ${disputed.map(x => `<button class="disputed" data-action="open-claim" data-i="${x.i}"><span aria-hidden="true">⚠</span> ${esc(t('disputedDetail'))}: ${esc(trunc(tx(x.cl.t), 70))}</button>`).join('')}</div></div>
      </div>
    </section>
    ${tourHTML()}
    <section class="panel tabpanel">
      <div class="tabs sticky-tabs" role="tablist" aria-label="${esc(t('caseTools'))}">${tabs.map(([k, l, ic]) => `<button class="tab" role="tab" aria-selected="${state.stageTab === k}" data-action="stage-tab" data-v="${k}"><span aria-hidden="true">${ic}</span> ${esc(t(l))}</button>`).join('')}</div>
      <div class="pbody" role="tabpanel">${content}</div>
    </section>
  </div>`;
}

function timelineHTML(c) {
  const sc = c.scenes, n = sc.length; const narrow = state.layout === 'phone';
  const years = sc.map(s => s.year); const ok = years.every(y => typeof y === 'number');
  const min = ok ? Math.min(...years) : 0, max = ok ? Math.max(...years) : 0;
  const proportional = ok && max - min > 0 && max - min <= 400;
  const raw = sc.map((s, i) => (proportional ? (s.year - min) / (max - min) : (n === 1 ? 0.5 : i / (n - 1))));
  const pos = raw.slice(); const d = Math.min(narrow ? 0.14 : 0.07, 1 / Math.max(1, n - 1));
  for (let i = 1; i < n; i++) pos[i] = Math.max(pos[i], pos[i - 1] + d);
  if (pos[n - 1] > 1) { pos[n - 1] = 1; for (let i = n - 2; i >= 0; i--) pos[i] = Math.min(pos[i], pos[i + 1] - d); }
  const clustered = proportional && pos.some((p, i) => Math.abs(p - raw[i]) > 0.02);
  let ticks = '';
  if (proportional) {
    const a = min, b = max, span = b - a;
    if (span <= 1.5) { for (let m = Math.ceil(a * 12); m <= Math.floor(b * 12); m++) { if (narrow && m % 2) continue; ticks += `<span class="tl-tick" style="left:${((m / 12 - a) / span * 100).toFixed(2)}%">${MONTHS[state.lang][((m % 12) + 12) % 12]}</span>`; } }
    else { const st = [1, 2, 5, 10, 20, 50, 100].find(s => span / s <= (narrow ? 4 : 9)) || 100; for (let y = Math.ceil(a / st) * st; y <= b; y += st) ticks += `<span class="tl-tick" style="left:${((y - a) / span * 100).toFixed(2)}%">${y}</span>`; }
  }
  const leaders = proportional ? sc.map((s, i) => `<span class="tl-true ${i === state.sceneIdx ? 'cur' : ''}" style="left:${(raw[i] * 100).toFixed(2)}%"></span>`).join('') : '';
  const gaps = (!ok || proportional) ? '' : sc.slice(1).map((s, i) => { const dy = s.year - sc[i].year; if (dy < 2) return ''; return `<span class="tl-gaplbl" style="left:${((pos[i] + pos[i + 1]) / 2 * 100).toFixed(2)}%">↔ ${esc(t('tlGap', Math.round(dy)))}</span>`; }).join('');
  const marks = sc.map((s, i) => { const dn = dateNoteOf(s); return `<button class="tl-mark ${s.decision ? 'dec' : ''} ${i < state.sceneIdx ? 'past' : ''} ${dn ? 'dn-' + dn : ''}" style="left:${(pos[i] * 100).toFixed(2)}%" data-action="goto" data-i="${i}" aria-current="${i === state.sceneIdx}" aria-label="${esc(t('sceneOf', i + 1, n) + ': ' + tx(s.date) + (dn ? ' (' + t('date_' + dn) + ')' : '') + (s.decision ? ', ' + t('decisionPoint') : ''))}" title="${esc(tx(s.date) + ' · ' + tx(s.place))}"><span>${i + 1}</span></button>`; }).join('');
  const cp = pos[state.sceneIdx]; const align = cp < 0.12 ? 'l' : cp > 0.88 ? 'r' : 'c';
  const scaleLbl = proportional ? t('tlProportional') : t('tlOrdinal');
  return `<div class="timeline" role="group" aria-label="${esc(t('timeline'))}">
    <div class="tl-rail">
      <div class="tl-axis"><span class="tl-fill" style="width:${(cp * 100).toFixed(2)}%"></span>${ticks}${leaders}</div>
      ${gaps}${marks}
      <span class="tl-cur ${align}" style="left:${(cp * 100).toFixed(2)}%" aria-hidden="true">${esc(tx(sc[state.sceneIdx].date))}</span>
      <input class="tl-scrub" type="range" min="0" max="${n - 1}" step="1" value="${state.sceneIdx}" data-action="scrub" aria-label="${esc(t('scrub'))}" aria-valuetext="${esc(t('sceneOf', state.sceneIdx + 1, n) + ': ' + tx(sc[state.sceneIdx].date))}">
    </div>
    <div class="tl-foot small muted"><span class="tl-scale" title="${esc(scaleLbl)}">${esc(proportional ? t('tlPropShort') : t('tlOrdShort'))}</span>${clustered ? `<span>· ${esc(t('tlCluster'))} <button class="linkbtn small" data-action="dialog" data-v="scenes">${esc(t('sceneList'))}</button></span>` : ''}</div>
  </div>`;
}

function sceneNotesHTML(c, sc) {
  const notes = state.notes.filter(nt => nt.target && nt.target.type === 'scene' && nt.target.caseId === c.id && nt.target.sceneId === sc.id);
  const dk = `scene-${c.id}-${sc.id}`;
  return `<div class="col">
    <div class="inset"><label class="lbl" for="sn">${esc(t('sceneNotePh'))}</label><div class="row small mb4">${attachChip(dk, { type: 'scene', caseId: c.id, sceneId: sc.id })}</div>
      <textarea id="sn" data-draft="${dk}" data-fk="${dk}" placeholder="${esc(t('notePh'))}">${esc(state.drafts[dk] || '')}</textarea>
      <div class="row mt8"><button class="btn small primary" data-action="save-scene-note" data-dk="${dk}">${esc(t('attachScene'))}</button><span class="small muted">${esc(tx(sc.date))} · ${esc(t('pdfP'))} ${esc(scenePdf(sc))}</span></div></div>
    ${notes.map(nt => noteItemHTML(nt)).join('')}
    <details class="small"><summary>${esc(t('caseSummary'))}</summary><p class="prose">${esc(tx(c.summary))}</p></details>
  </div>`;
}

/* ---------- source inspector: reference · selected claim · why disputed · source records ---------- */
function sourceRecordHTML(id, claim) {
  const s = SOURCES[id]; const rel = claim ? relOf(claim, id) : null;
  return `<li class="src ${claim && claim.s.includes(id) ? 'hl' : ''}"><div class="src-title">${esc(s.title)}</div>
    <div class="row small">${srcBadge(s.status)}${rel ? `<span class="rel rel-${rel}">${esc(t('rel_' + rel))}</span>` : ''}${s.reviewedAt ? `<span class="muted">${esc(t('reviewedOn', s.reviewedAt))}</span>` : ''}${s.url ? `<button class="linkbtn small" data-action="ext" data-url="${esc(s.url)}">${esc(t('openLink'))} ↗</button>` : ''}</div></li>`;
}
function sourceCardHTML() {
  const c = cur(); const sc = curScene();
  if (!sc) return `<div class="col"><div class="pagebox"><span class="small muted">${esc(t('bookRef'))}</span><span class="pg">${esc(t('pdfP'))} ${esc(pagesStr(c.pdf))}</span><span class="small">${esc(t('chShort'))} ${c.ch} · ${esc(tx(CHAPTERS[c.ch - 1].title))}</span><span class="small muted">${esc(t('printFromIndex'))} (${esc(t('caseLevel'))}): ${esc(c.print ? tx(c.print) : '—')}</span></div>${statusChip(c)}</div>`;
  const sel = state.hlClaim != null ? sc.claims[state.hlClaim] : null;
  const ids = [...new Set(sc.refs.map(r => r.s))];
  const thenClaims = sc.claims.map((cl, i) => ({ cl, i })).filter(x => x.cl.tag === 'event');
  const laterClaims = sc.claims.map((cl, i) => ({ cl, i })).filter(x => x.cl.tag !== 'event');
  const claimBtn = ({ cl, i }) => `<li><button class="claim ${cl.tag} ${state.hlClaim === i ? 'sel' : ''}" data-action="claim-hl" data-i="${i}" aria-pressed="${state.hlClaim === i}">${tagBadge(cl.tag)}<span class="ct">${esc(tx(cl.t))}</span><span class="small muted">${cl.s.length} ${esc(t(cl.s.length === 1 ? 'srcOne' : 'srcMany'))}</span></button></li>`;
  let disputeBox = '';
  if (sel && sel.dispute) {
    disputeBox = `<section class="dispute" aria-label="${esc(t('whyDisputed'))}"><h3>${esc(t('whyDisputed'))}</h3>${sel.dispute.scope ? `<p class="small">${esc(tx(sel.dispute.scope))}</p>` : ''}
      <div class="accounts">${sel.dispute.accounts.map((a, j) => `<div class="account"><div class="acc-h">${esc(t('accountN', String.fromCharCode(65 + j)))}</div><p class="prose">${esc(tx(a.t))}</p><ul class="acc-src">${a.s.map(id => `<li>${esc(trunc(SOURCES[id].title, 90))} ${srcBadge(SOURCES[id].status)}</li>`).join('')}</ul></div>`).join('')}</div>
      <p class="openpt"><strong>${esc(t('openPoint'))}</strong> ${esc(tx(sel.dispute.open))}</p></section>`;
  } else if (sel && sel.tag === 'conflict') {
    disputeBox = `<section class="dispute"><h3>${esc(t('whyDisputed'))}</h3><p class="small">${esc(t('disputeNoStruct'))}</p></section>`;
  }
  const selBox = sel ? `<section class="selclaim"><h3>${esc(t('selClaim'))}</h3><div class="claim-big ${sel.tag}">${tagBadge(sel.tag)}<p class="prose">${esc(tx(sel.t))}</p></div>
      ${sel.tag === 'klaas' ? `<p class="small muted">${esc(t('klaasNote'))}</p>` : ''}${sel.tag === 'assume' ? `<p class="small muted">${esc(t('assumeNote'))}</p>` : ''}
      <button class="btn small ghost" data-action="claim-hl" data-i="${state.hlClaim}">${esc(t('clearSel'))}</button></section>` : `<p class="small muted">${esc(t('pickClaim'))}</p>`;
  return `<div class="col srccard">
    <div class="pagebox"><span class="small muted">${esc(t('bookRef'))} · ${esc(t('ctxScene'))} ${state.sceneIdx + 1}</span><span class="pg">${esc(t('pdfP'))} ${esc(scenePdf(sc))}</span>
      <span class="small">${esc(BOOK.author)}, <em>Fluke</em> · ${esc(t('chShort'))} ${c.ch} (${esc(tx(CHAPTERS[c.ch - 1].title))})</span>
      <details class="small"><summary>${esc(t('printFromIndex'))}</summary><div class="muted">${esc(c.print ? tx(c.print) : '—')}</div><div class="muted">${esc(tx(BOOK.printNote))}</div></details></div>
    ${selBox}${disputeBox}
    <section><h3>${esc(sel ? t('srcForClaim') : t('refsTitle'))} (${sel ? sel.s.length : ids.length})</h3><ul class="srcs">${(sel ? sel.s : ids).map(id => sourceRecordHTML(id, sel)).join('')}</ul>
      ${sel ? `<details class="small"><summary>${esc(t('otherSceneSources'))}</summary><ul class="srcs">${ids.filter(x => !sel.s.includes(x)).map(id => sourceRecordHTML(id, null)).join('') || '<li class="muted">—</li>'}</ul></details>` : ''}</section>
    <section><h3>${esc(t('claimsTitle'))}</h3>
      <h4>${esc(t('claimsThen'))}</h4><ul class="claims">${thenClaims.map(claimBtn).join('') || `<li class="small muted">—</li>`}</ul>
      ${laterClaims.length ? (state.know === 'then' ? `<details class="later"><summary>${esc(t('claimsLater', laterClaims.length))}</summary><p class="small muted">${esc(t('claimsLaterNote'))}</p><ul class="claims">${laterClaims.map(claimBtn).join('')}</ul></details>` : `<h4>${esc(t('claimsLaterOpen'))}</h4><ul class="claims">${laterClaims.map(claimBtn).join('')}</ul>`) : ''}
    </section>
    <p class="small muted legend-note">${esc(t('labelLegend'))}</p>
  </div>`;
}

/* ---------- causes: graph + keyboard-accessible edge list ---------- */
const hexPath = (x, y, w, h) => { const k = 12; return `M${x + k},${y} L${x + w - k},${y} L${x + w},${y + h / 2} L${x + w - k},${y + h} L${x + k},${y + h} L${x},${y + h / 2} Z`; };
function causesGeometry(cs) {
  const NW = 170, NH = 62, CX = 240, RY = 112;
  const pos = id => { const nd = cs.nodes.find(x => x.id === id); return { x: 30 + nd.col * CX, y: 34 + nd.row * RY, nd }; };
  const cols = Math.max(...cs.nodes.map(n => n.col)) + 1, rows = Math.max(...cs.nodes.map(n => n.row)) + 1;
  return { NW, NH, pos, W: 60 + (cols - 1) * CX + NW, H: 60 + (rows - 1) * RY + NH };
}
const EDGE_COL = { event: 'var(--ev)', klaas: 'var(--interp)', assume: 'var(--hyp)', conflict: 'var(--warn)' };
function causesHTML(c) {
  const cs = c.causes; if (!cs) return `<p class="muted">—</p>`;
  const G = causesGeometry(cs); const { NW, NH, pos, W, H } = G;
  const sel = state.edgeId; const selE = cs.edges.find(x => x.id === sel);
  const near = new Set(); if (selE) { near.add(selE.a); near.add(selE.b); }
  const showLbl = e => state.allLabels || e.id === sel || (selE && (near.has(e.a) && near.has(e.b)));
  let edges = '', nodes = '';
  cs.edges.forEach(e => {
    const A = pos(e.a), B = pos(e.b); let x1 = A.x + NW, y1 = A.y + NH / 2, x2 = B.x, y2 = B.y + NH / 2;
    if (A.nd.col === B.nd.col) { x1 = A.x + NW / 2; x2 = B.x + NW / 2; y1 = A.y + (B.y > A.y ? NH : 0); y2 = B.y + (B.y > A.y ? 0 : NH); }
    if (B.nd.col < A.nd.col) { x1 = A.x; x2 = B.x + NW; }
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const d = A.nd.col === B.nd.col ? `M${x1},${y1} L${x2},${y2}` : `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`;
    const isSel = sel === e.id; const dim = sel && !isSel ? 'dim' : ''; const col = EDGE_COL[e.tag];
    const dash = e.tag === 'assume' ? 'stroke-dasharray="6 5"' : '';
    const lbl = showLbl(e) ? `<rect x="${mx - 44}" y="${my - 12}" width="88" height="24" rx="12" fill="var(--panel)" stroke="${col}" stroke-width="${isSel ? 2 : 1}"/>${svgText(mx, my + 4.5, t('tagS_' + e.tag), { anchor: 'middle', size: 11.5, fill: 'var(--text)', weight: isSel ? 700 : 500 })}`
      : `<circle cx="${mx}" cy="${my}" r="5" fill="var(--panel)" stroke="${col}" stroke-width="2"/>`;
    edges += `<g class="edge-hit ${dim}" tabindex="-1" data-action="edge" data-id="${e.id}" aria-hidden="true">
      <path d="${d}" fill="none" stroke="transparent" stroke-width="18"/>${isSel ? `<path d="${d}" fill="none" stroke="${col}" stroke-opacity=".25" stroke-width="12"/>` : ''}
      <path d="${d}" fill="none" stroke="${col}" stroke-width="${isSel ? 3.5 : 2}" ${dash} marker-end="url(#arrC)"/>${lbl}</g>`;
  });
  cs.nodes.forEach(nd => {
    const p = pos(nd.id); const lines = wrapLines(tx(nd.n), 23).slice(0, 3); const dim = sel && !near.has(nd.id) ? 'dim' : '';
    const fill = near.has(nd.id) ? 'var(--selected)' : 'var(--raised)';
    const shape = nd.kind === 'chance' ? `<rect x="${p.x}" y="${p.y}" width="${NW}" height="${NH}" rx="31" fill="${fill}" stroke="var(--text2)" stroke-width="1.5" stroke-dasharray="1 0"/>`
      : nd.kind === 'decision' ? `<rect x="${p.x}" y="${p.y}" width="${NW}" height="${NH}" rx="8" fill="${fill}" stroke="var(--accent)" stroke-width="1.5"/><rect x="${p.x}" y="${p.y}" width="6" height="${NH}" rx="3" fill="var(--accent)"/>`
        : nd.kind === 'outcome' ? `<rect x="${p.x}" y="${p.y}" width="${NW}" height="${NH}" rx="8" fill="${fill}" stroke="var(--text)" stroke-width="1.5"/><rect x="${p.x + 3}" y="${p.y + 3}" width="${NW - 6}" height="${NH - 6}" rx="6" fill="none" stroke="var(--text)" stroke-width=".8"/>`
          : `<path d="${hexPath(p.x, p.y, NW, NH)}" fill="${near.has(nd.id) ? 'var(--selected)' : 'var(--scene)'}" stroke="var(--outline)" stroke-width="1.5"/>`;
    const act = typeof nd.scene === 'number' ? `data-action="goto-scene-tab" data-i="${nd.scene}" style="cursor:pointer"` : '';
    nodes += `<g class="${dim}" ${act} aria-hidden="true">${shape}${svgText(p.x + NW / 2, p.y - 6, t('k_' + nd.kind), { anchor: 'middle', size: 10.5, fill: 'var(--text3)' })}${lines.map((l, j) => svgText(p.x + NW / 2 + (nd.kind === 'decision' ? 3 : 0), p.y + NH / 2 - (lines.length - 1) * 7 + j * 14 + 4, l, { anchor: 'middle', size: 11.5 })).join('')}</g>`;
  });
  const z = state.zoom || 1, vw = W / z, vh = H / z; const px = clamp(state.pan.x, -W * 0.2, W - vw * 0.5), py = clamp(state.pan.y, -H * 0.2, H - vh * 0.5);
  const nodeName = id => tx(cs.nodes.find(x => x.id === id).n);
  const list = `<div class="tblwrap ${state.edgeList ? '' : 'sr-only'}"><table class="tbl small edge-list"><caption>${esc(t('edgeListCap'))}</caption><thead><tr><th scope="col">${esc(t('fromLbl'))}</th><th scope="col">${esc(t('toLbl'))}</th><th scope="col">${esc(t('evidenceCat'))}</th><th scope="col"><span class="sr-only">${esc(t('openLinkDetail'))}</span></th></tr></thead><tbody>${cs.edges.map(e => `<tr class="${e.id === sel ? 'sel' : ''}"><td>${esc(nodeName(e.a))}</td><td>${esc(nodeName(e.b))}</td><td>${tagBadge(e.tag, true)}</td><td><button class="btn small" data-action="edge" data-id="${e.id}" aria-pressed="${e.id === sel}" aria-label="${esc(t('openLinkDetail') + ': ' + nodeName(e.a) + ' → ' + nodeName(e.b))}">${esc(t('openLinkDetail'))}</button></td></tr>`).join('')}</tbody></table></div>`;
  let detail = `<div class="hint-empty">→ ${esc(t('selectEdge'))}</div>`;
  if (selE) {
    const A = cs.nodes.find(x => x.id === selE.a), B = cs.nodes.find(x => x.id === selE.b);
    detail = `<div class="card edge-card ${selE.tag}" aria-live="polite"><div class="row">${tagBadge(selE.tag)}<strong class="grow">${esc(tx(A.n))} → ${esc(tx(B.n))}</strong><button class="btn ghost small" data-action="edge-clear" aria-label="${esc(t('close'))}">✕</button></div>
      <h4>${esc(t('edgeBasis'))}</h4><div class="prose">${esc(tx(selE.why))}</div>
      <h4>${esc(t('evidenceCat'))}</h4><p class="small">${esc(t('edgeCat_' + selE.tag))}</p>
      <h4>${esc(t('refsTitle'))}</h4><ul class="srcs">${selE.s.map(id => sourceRecordHTML(id, null)).join('')}</ul>
      <h4>${esc(t('uncertainty'))}</h4><p class="small">${esc(t('edgeUnc_' + selE.tag))}</p>
      <p class="small chrono"><strong>${esc(t('timeNote'))}</strong></p>
      <div class="row">${typeof A.scene === 'number' ? `<button class="btn small" data-action="goto-scene-tab" data-i="${A.scene}">${esc(t('goSceneN', A.scene + 1))}</button>` : ''}${typeof B.scene === 'number' ? `<button class="btn small" data-action="goto-scene-tab" data-i="${B.scene}">${esc(t('goSceneN', B.scene + 1))}</button>` : ''}<button class="btn small primary" data-action="ask-edge" data-id="${selE.id}">${esc(t('qa_edge'))}</button></div></div>`;
  }
  return `<div class="col causes"><p class="small muted">${esc(t('causesHelp'))} <strong>${esc(t('timeNote'))}</strong></p>
    <div class="legend small" aria-label="${esc(t('legend'))}"><span><svg width="22" height="14" aria-hidden="true"><path d="${hexPath(1, 1, 20, 12)}" fill="var(--scene)" stroke="var(--outline)"/></svg> ${esc(t('k_bg'))}</span><span><svg width="22" height="14" aria-hidden="true"><rect x="1" y="1" width="20" height="12" rx="3" fill="var(--raised)" stroke="var(--accent)"/><rect x="1" y="1" width="3" height="12" fill="var(--accent)"/></svg> ${esc(t('k_decision'))}</span><span><svg width="22" height="14" aria-hidden="true"><rect x="1" y="1" width="20" height="12" rx="6" fill="var(--raised)" stroke="var(--text2)"/></svg> ${esc(t('k_chance'))}</span><span><svg width="22" height="14" aria-hidden="true"><rect x="1" y="1" width="20" height="12" rx="3" fill="var(--raised)" stroke="var(--text)"/><rect x="3" y="3" width="16" height="8" rx="2" fill="none" stroke="var(--text)" stroke-width=".7"/></svg> ${esc(t('k_outcome'))}</span>
      ${TAGS.map(k => `<span><svg width="26" height="10" aria-hidden="true"><line x1="1" x2="25" y1="5" y2="5" stroke="${EDGE_COL[k]}" stroke-width="2.5" ${k === 'assume' ? 'stroke-dasharray="5 4"' : ''}/></svg> ${esc(t('tag_' + k))}</span>`).join('')}</div>
    <div class="row graph-tools" role="toolbar" aria-label="${esc(t('graphTools'))}"><div class="seg"><button class="btn small" data-action="zoom" data-v="-1" aria-label="${esc(t('zoomOut'))}">−</button><button class="btn small" data-action="zoom" data-v="0">${esc(t('fit'))}</button><button class="btn small" data-action="zoom" data-v="1" aria-label="${esc(t('zoomIn'))}">+</button></div>
      <div class="seg" role="group" aria-label="${esc(t('pan'))}"><button class="btn small" data-action="pan" data-v="l" aria-label="${esc(t('panLeft'))}">←</button><button class="btn small" data-action="pan" data-v="u" aria-label="${esc(t('panUp'))}">↑</button><button class="btn small" data-action="pan" data-v="d" aria-label="${esc(t('panDown'))}">↓</button><button class="btn small" data-action="pan" data-v="r" aria-label="${esc(t('panRight'))}">→</button></div>
      <button class="btn small" data-action="graph-reset">${esc(t('reset'))}</button><button class="btn small" data-action="all-labels" aria-pressed="${!!state.allLabels}">${esc(t('allLabels'))}</button><span class="spacer"></span><button class="btn small" data-action="edge-list" aria-pressed="${!!state.edgeList}">${esc(t('edgeList'))}</button></div>
    <div class="graph-wrap" data-pan="1"><svg viewBox="${px.toFixed(1)} ${py.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(t('graphAria', cs.nodes.length, cs.edges.length))}"><defs><marker id="arrC" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--text2)"/></marker></defs>${edges}${nodes}</svg></div>
    ${list}${detail}</div>`;
}

/* ---------- alternatives: shared history once → branch point → first divergence → paths ---------- */
function stepRow(st, first) {
  if (st.d === 'same') return { cls: 'same', html: `<span class="ftag">${esc(t('sameAsHist'))}</span>${esc(tx(st.t))}` };
  return { cls: 'h' + (first ? ' first' : '') + (st.aff ? ' aff' : ''), html: `<span class="ftag">${first ? '<span aria-hidden="true">◆</span> ' + esc(t('firstDiv')) + ' · ' : ''}${esc(t('hypLabel'))}${st.aff ? ' · ' + esc(t('affected')) : ''}</span>${esc(tx(st.t))}` };
}
function branchCard(c, bp, b) {
  const dk = `bn-${c.id}-${bp.id}-${b.id}`, ek = `en-${c.id}-${bp.id}-${b.id}`;
  const notes = state.notes.filter(nt => nt.target && nt.target.type === 'branch' && nt.target.caseId === c.id && nt.target.bpId === bp.id && nt.target.branchId === b.id);
  const li = arr => (arr && arr.length ? `<ul class="tight">${arr.map(x => `<li>${esc(tx(x))}</li>`).join('')}</ul>` : '—');
  return `<article class="card hypc" aria-label="${esc(t('hypLabel') + ' ' + b.id)}"><h3 class="h-alt"><span class="tag assume">${esc(t('hypLabel'))} ${esc(b.id)}</span> ${esc(tx(b.title))}</h3>
    <dl class="kv"><dt>${esc(t('changed'))}</dt><dd>${esc(tx(bp.change))}</dd><dt>${esc(t('constants'))}</dt><dd>${li(b.constants)}</dd>
    <dt>${esc(t('firstEffect'))}</dt><dd>${esc(tx(b.firstEffect))}</dd><dt>${esc(t('amp'))}</dt><dd>${li(b.amp)}</dd><dt>${esc(t('lim'))}</dt><dd>${li(b.lim)}</dd>
    <dt>${esc(t('extra'))}</dt><dd>${tagBadge('assume', true)} ${esc(tx(b.extra))}</dd><dt>${esc(t('whyUnc'))}</dt><dd>${esc(tx(b.why))}</dd>
    <dt>${esc(t('rejoinQ'))}</dt><dd><span class="tag ${b.reconverge ? 're' : 'open'}">${esc(b.reconverge ? t('reconv') : t('open'))}</span></dd></dl>
    <hr class="sep"><label class="lbl" for="${dk}">${esc(t('noteOnBranch'))}</label><div class="row small mb4">${attachChip(dk, { type: 'branch', caseId: c.id, bpId: bp.id, branchId: b.id })}</div><textarea id="${dk}" data-draft="${dk}" data-fk="${dk}" placeholder="${esc(t('notePh'))}">${esc(state.drafts[dk] || '')}</textarea>
    <div class="row mt8"><button class="btn small" data-action="save-branch-note" data-dk="${dk}" data-bp="${bp.id}" data-b="${b.id}">${esc(t('saveNote'))}</button></div>
    <label class="lbl mt8" for="${ek}">${esc(t('expNoteLbl'))}</label><input type="text" id="${ek}" data-draft="${ek}" data-fk="${ek}" value="${esc(state.drafts[ek] || '')}">
    <div class="row mt8"><button class="btn small primary" data-action="save-exp" data-bp="${bp.id}" data-b="${b.id}" data-ek="${ek}">${esc(t('saveExp'))}</button></div>
    ${notes.map(nt => noteItemHTML(nt)).join('')}</article>`;
}
function altHTML(c) {
  const bps = c.branchPoints || [];
  if (!bps.length) return `<div class="empty"><strong>${esc(t('noBranchSet'))}</strong><div class="small muted">${esc(t('noBranchSetHint'))}</div></div>`;
  const bp = bps.find(x => x.id === state.bpId) || bps[0];
  const cmp = state.cmp && state.cmp.bp === bp.id ? state.cmp.ids : bp.branches.slice(0, 2).map(b => b.id);
  const chosen = bp.branches.filter(b => cmp.includes(b.id));
  const shared = c.scenes.slice(0, bp.scene); const histCont = c.scenes.slice(bp.scene);
  const custom = state.customPreview ? customBranchObj(c) : null;
  const cols = [{ key: 'hist', label: t('histCont'), steps: histCont.map((s, i) => ({ cls: i === 0 ? 'bpnode' : '', html: `<span class="ftag">${i === 0 ? '<span aria-hidden="true">◆</span> ' + esc(t('bpChoose')) + ' · ' : ''}${esc(t('sourcedHist'))} · ${esc(t('pdfP'))} ${esc(scenePdf(s))}</span><strong>${esc(tx(s.date))}</strong> ${esc(trunc(tx(s.observed), 110))}` })), hist: true },
    ...chosen.map(b => ({ key: b.id, label: `${t('hypLabel')} ${b.id} · ${tx(b.title)}`, steps: branchSteps(b, bp).map((st, i) => stepRow(st, i === 0 || (i > 0 && branchSteps(b, bp).slice(0, i).every(x => x.d === 'same')))), end: b.reconverge })),
    ...(custom ? [{ key: '★', label: '★ ' + tx(custom.b.title), steps: branchSteps(custom.b, custom.bp).map((st, i) => stepRow(st, i === 0)), end: custom.b.reconverge, custom: true }] : [])];
  const phone = state.layout === 'phone';
  const pane = phone ? (cols.find(x => x.key === state.altPane) || cols[0]) : null;
  const colHTML = col => `<div class="path-col ${col.hist ? 'hist' : 'hyp'}"><h3 class="path-h">${col.hist ? `<span class="tag event">${esc(t('solidLine'))}</span>` : `<span class="tag assume">${esc(t('dashedLine'))}</span>`} ${esc(col.label)}</h3><ol class="steps-list">${col.steps.map(s => `<li class="${s.cls}">${s.html}</li>`).join('')}</ol>${col.hist ? '' : `<div class="path-end ${col.end ? 're' : 'open'}">${col.end ? '↩ ' + esc(t('reconv')) : '? ' + esc(t('open'))}</div>`}</div>`;
  const summary = `<div class="tblwrap"><table class="tbl small cmp-sum"><caption>${esc(t('cmpSummary'))}</caption><thead><tr><th scope="col"></th>${chosen.map(b => `<th scope="col">${esc(t('hypLabel'))} ${esc(b.id)}</th>`).join('')}</tr></thead><tbody>
    <tr><th scope="row">${esc(t('firstEffect'))}</th>${chosen.map(b => `<td>${esc(tx(b.firstEffect))}</td>`).join('')}</tr>
    <tr><th scope="row">${esc(t('extra'))}</th>${chosen.map(b => `<td>${esc(tx(b.extra))}</td>`).join('')}</tr>
    <tr><th scope="row">${esc(t('rejoinQ'))}</th>${chosen.map(b => `<td>${esc(b.reconverge ? t('reconv') : t('open'))}</td>`).join('')}</tr>
    <tr><th scope="row">${esc(t('whyUnc'))}</th>${chosen.map(b => `<td>${esc(trunc(tx(b.why), 160))}</td>`).join('')}</tr></tbody></table></div>`;
  const caseExps = state.exps.filter(x => x.caseId === c.id);
  let cmpView = '';
  if (state.expSel.length === 2) {
    const [a, b] = state.expSel.map(id => state.exps.find(x => x.id === id)).filter(Boolean);
    if (a && b) cmpView = `<div class="grid2 mt8">${[a, b].map(x => `<div class="card hypc"><h4><span class="tag assume">${esc(tx(x.label) || t('hypScenario'))}</span> ${esc(x.branchTitle)}</h4><dl class="kv"><dt>${esc(t('divergeAt'))}</dt><dd>${esc(x.divergence.date)}</dd><dt>${esc(t('changed'))}</dt><dd>${esc(x.changedCondition)}</dd><dt>${esc(t('constants'))}</dt><dd>${esc(x.heldConstant.join(' · ') || '—')}</dd><dt>${esc(t('firstEffect'))}</dt><dd>${esc(x.firstEffect || '—')}</dd><dt>${esc(t('extra'))}</dt><dd>${esc(x.assumptions.join(' · ') || '—')}</dd><dt>${esc(t('myNote'))}</dt><dd class="usertext">${esc(x.personalNote || '—')}</dd></dl></div>`).join('')}</div>`;
  }
  const f = (k, lbl, ta, extra = '') => `<div><label class="lbl" for="cb-${k}">${esc(lbl)} ${extra ? `<span class="muted">${esc(extra)}</span>` : ''}</label>${ta ? `<textarea id="cb-${k}" data-draft="cb-${k}" data-fk="cb-${k}">${esc(state.drafts['cb-' + k] || '')}</textarea>` : `<input type="text" id="cb-${k}" data-draft="cb-${k}" data-fk="cb-${k}" value="${esc(state.drafts['cb-' + k] || '')}">`}</div>`;
  const dsel = state.drafts['cb-scene'] ?? String(bp.scene);
  return `<div class="col alt">
    <div class="row bp-pick" role="group" aria-label="${esc(t('bpPick'))}">${bps.map(x => `<button class="btn small" data-action="bp" data-id="${x.id}" aria-pressed="${x.id === bp.id}"><span aria-hidden="true">◆</span> ${esc(tx(c.scenes[x.scene].date))}</button>`).join('')}</div>
    <div class="question ${phone ? 'sticky-q' : ''}"><span class="small muted">${esc(t('bpQ'))}</span><div class="qtext">${esc(tx(bp.q))}</div><span class="small"><strong>${esc(t('changed'))}:</strong> ${esc(tx(bp.change))}</span></div>
    ${bp.branches.length > 2 ? `<div class="row small"><span class="muted">${esc(t('compareHint'))}</span>${bp.branches.map(b => `<label class="row chk"><input type="checkbox" data-action="cmp" data-bp="${bp.id}" data-id="${b.id}" ${cmp.includes(b.id) ? 'checked' : ''}> ${esc(b.id)} · ${esc(tx(b.title))}</label>`).join('')}</div>` : ''}
    <details class="shared" ${state.sharedOpen ? 'open' : ''} data-action-toggle="__shared"><summary><span class="tag event">${esc(t('solidLine'))}</span> ${esc(t('sharedHist', shared.length))}</summary>${shared.length ? `<ol class="steps-list">${shared.map(s => `<li><span class="ftag">${esc(t('sourcedHist'))} · ${esc(t('pdfP'))} ${esc(scenePdf(s))}</span><strong>${esc(tx(s.date))}</strong> ${esc(trunc(tx(s.observed), 120))}</li>`).join('')}</ol>` : `<p class="small muted">${esc(t('noShared'))}</p>`}</details>
    <div class="fork"><span class="fork-dot" aria-hidden="true">◆</span> <strong>${esc(t('bpChoose'))}</strong> · ${esc(tx(c.scenes[bp.scene].date))} — ${esc(tx(bp.change))}</div>
    ${phone ? `<div class="seg wide" role="tablist" aria-label="${esc(t('paths'))}">${cols.map(col => `<button class="btn small" role="tab" data-action="alt-pane" data-v="${esc(col.key)}" aria-selected="${pane.key === col.key}" aria-pressed="${pane.key === col.key}">${esc(col.hist ? t('histShort') : col.custom ? '★' : t('hypLabel') + ' ' + col.key)}</button>`).join('')}</div>${colHTML(pane)}`
      : `<div class="paths" style="--n:${cols.length}">${cols.map(colHTML).join('')}</div>`}
    ${chosen.length ? summary : ''}
    <div class="${phone ? 'col' : 'grid' + Math.max(1, chosen.length)}">${(phone ? chosen.filter(b => b.id === state.altPane) : chosen).map(b => branchCard(c, bp, b)).join('')}</div>
    <details class="inset builder" ${state.drafts['cb-open'] === '1' ? 'open' : ''} data-action-toggle="cb-open"><summary><strong>★ ${esc(t('customBranch'))}</strong></summary>
      <p class="small muted">${esc(t('customHint'))}</p>
      <div class="col">
        <div class="grid2"><div><label class="lbl" for="cb-bp">${esc(t('bpChoose'))}</label><select id="cb-bp" data-draft="cb-bp" data-fk="cb-bp" data-rerender="1"><option value="">${esc(t('ownPoint'))}</option>${bps.map(x => `<option value="${x.id}" ${state.drafts['cb-bp'] === x.id ? 'selected' : ''}>◆ ${esc(tx(c.scenes[x.scene].date))} — ${esc(trunc(tx(x.q), 50))}</option>`).join('')}</select></div>
        <div><label class="lbl" for="cb-scene">${esc(t('divergeAt'))}</label><select id="cb-scene" data-draft="cb-scene" data-fk="cb-scene" ${state.drafts['cb-bp'] ? 'disabled' : ''}>${c.scenes.map((s, i) => `<option value="${i}" ${String(i) === String(dsel) ? 'selected' : ''}>${i + 1}. ${esc(tx(s.date))}</option>`).join('')}</select></div></div>
        ${f('title', t('branchTitle'), false)}${f('change', t('condChange'), false)}${f('const', t('constants'), true, t('lines'))}${f('first', t('firstEffect'), true)}
        ${f('amp', t('amp'), true, t('lines'))}${f('lim', t('lim'), true, t('lines'))}${f('extra', t('extra'), true)}${f('why', t('whyUnc'), true)}${f('note', t('myNote'), true)}
        <label class="row small chk"><input type="checkbox" data-draft-check="cb-re" ${state.drafts['cb-re'] === '1' ? 'checked' : ''}> ${esc(t('reconv'))}</label>
        <div class="row"><button class="btn small" data-action="cb-draft">${esc(t('draftFromAssistant'))}</button><button class="btn small" data-action="cb-preview">${esc(t('previewBranch'))}</button><button class="btn small" data-action="cb-clear">${esc(t('clearForm'))}</button><span class="spacer"></span><button class="btn small primary" data-action="cb-save">${esc(t('saveExp'))}</button></div>
        <p class="small muted">${esc(t('builderSaveNote'))}</p>
      </div></details>
    <details class="inset" ${state.drafts['toy-open'] === '1' ? 'open' : ''} data-action-toggle="toy-open"><summary><strong>${esc(t('toy'))}</strong></summary>${toyHTML()}</details>
    <div class="inset"><div class="row"><h3 class="grow">${esc(t('savedExps'))} (${caseExps.length})</h3>
      <button class="btn small" data-action="export-exps" ${caseExps.length ? '' : 'disabled'}>⤓ ${esc(t('exportJson'))}</button></div>
      ${caseExps.length ? `<ul class="exp-list">${caseExps.map(x => `<li class="row"><input type="checkbox" data-action="exp-sel" data-id="${x.id}" ${state.expSel.includes(x.id) ? 'checked' : ''} aria-label="${esc(t('compare') + ': ' + x.branchTitle)}"><span class="grow"><span class="tag assume">${esc(t('hypScenario'))}</span> ${esc(x.branchTitle)} <span class="small muted">${esc(x.divergence.date)} · ${esc(new Date(x.created).toLocaleString(state.lang))}</span></span><button class="btn small" data-action="export-one" data-id="${x.id}">JSON</button><button class="btn small danger" data-action="del-exp" data-id="${x.id}">${esc(state.armedDelete === x.id ? t('delConfirm') : t('del'))}</button></li>`).join('')}</ul>${state.expSel.length === 2 ? '' : `<p class="small muted">${esc(t('compareTwo'))}</p>`}` : `<p class="small muted">${esc(t('noExps'))}</p>`}
      ${cmpView}</div>
  </div>`;
}
