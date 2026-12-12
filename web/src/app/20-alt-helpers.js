/* ---------- evidence labels and alternatives helpers ---------- */
const TAGS = ['event', 'klaas', 'assume', 'conflict'];
/* icons: a sourced event is a claim classification (◉); it never uses the ✓ that marks a source that was read */
const TAG_ICON = { event: '◉', klaas: '❝', assume: '◌', conflict: '⚠' };
const SRC_ICON = { read: '✓', conflict: '⚠', snippet: '…', cited: '↗', unreadable: '∅', inaccessible: '⨯', book: '📖' };
const tagBadge = (tag, short) => `<span class="tag ${tag}"><span aria-hidden="true">${TAG_ICON[tag]}</span> ${esc(short ? t('tagS_' + tag) : t('tag_' + tag))}</span>`;
const srcBadge = st => `<span class="sbadge s-${st}"><span aria-hidden="true">${SRC_ICON[st] || '•'}</span> ${esc(t('src_' + st))}</span>`;
const relOf = (claim, sid) => (claim.rel && claim.rel[sid]) || (claim.dispute ? (claim.dispute.accounts.some(a => a.s.includes(sid)) ? 'account' : 'mentions') : claim.tag === 'conflict' ? 'disputes' : 'supports');

function branchSteps(b, bp) {
  if (b.steps && b.steps.length) return b.steps;
  return [{ t: bp.change, d: 'div' }, { t: b.firstEffect, d: 'hyp', aff: true }, { t: b.reconverge ? L(UI.tr.reconv, UI.en.reconv) : L(UI.tr.open, UI.en.open), d: b.reconverge ? 're' : 'open' }];
}
function customBranchObj(c) {
  const g = k => (state.drafts['cb-' + k] || '').trim();
  const lines = k => g(k).split('\n').map(s => s.trim()).filter(Boolean).map(s => L(s, s));
  const sceneIdx = clamp(parseInt(state.drafts['cb-scene'] ?? state.sceneIdx, 10) || 0, 0, c.scenes.length - 1);
  if (!g('change')) return null;
  const bpBase = (c.branchPoints || []).find(x => x.id === state.drafts['cb-bp']);
  return {
    bp: { id: bpBase ? bpBase.id : 'custom', scene: bpBase ? bpBase.scene : sceneIdx, q: bpBase ? bpBase.q : null, change: L(g('change'), g('change')) },
    b: { id: '★', title: L(g('title') || g('change'), g('title') || g('change')), constants: lines('const'), firstEffect: L(g('first'), g('first')), amp: lines('amp'), lim: lines('lim'), extra: L(g('extra'), g('extra')), why: L(g('why'), g('why')), reconverge: state.drafts['cb-re'] === '1' }
  };
}
function toyHTML() {
  const g = (k, d) => state.drafts['toy-' + k] ?? String(d);
  const out = state.toyOut;
  return `<p class="small">${esc(t('toyNote'))}</p><div class="grid2">
    <div><label class="lbl" for="toy-p">${esc(t('toyRe'))}</label><input type="number" id="toy-p" min="0" max="1" step="0.01" data-draft="toy-p" data-fk="toy-p" value="${esc(g('p', 0.15))}"></div>
    <div><label class="lbl" for="toy-s">${esc(t('toySteps'))}</label><input type="number" id="toy-s" min="1" max="100" step="1" data-draft="toy-s" data-fk="toy-s" value="${esc(g('s', 12))}"></div>
    <div><label class="lbl" for="toy-r">${esc(t('toyRuns'))}</label><input type="number" id="toy-r" min="1" max="5000" step="1" data-draft="toy-r" data-fk="toy-r" value="${esc(g('r', 200))}"></div>
    <div><label class="lbl" for="toy-seed">${esc(t('toySeed'))}</label><input type="number" id="toy-seed" step="1" data-draft="toy-seed" data-fk="toy-seed" value="${esc(g('seed', 42))}"></div></div>
    <div class="row mt8"><button class="btn small primary" data-action="toy-run">${esc(t('toyRun'))}</button><button class="btn small" data-action="toy-reset">${esc(t('reset'))}</button><span class="small muted">${esc(t('toySame'))}</span></div>
    ${out ? `<div class="toy-out" id="toy-out"><span class="tag illus">${esc(t('illustration'))}</span> <strong>${esc(t('toyOut', out.re, out.div, out.n))}</strong>
      <div class="bar2" aria-hidden="true"><i style="width:${(out.re / out.n * 100).toFixed(1)}%"></i></div>
      <div class="small muted">${esc(t('toyInputs'))}: p=${out.p} · ${esc(t('toySteps'))}=${out.s} · ${esc(t('toyRuns'))}=${out.n} · seed=${out.seed}</div>
      <div class="small muted">${esc(t('toyNotHist'))}</div></div>` : ''}`;
}
/* deterministic toy model: identical inputs and seed always reproduce the same result */
function toyModel(p, s, n, seed) {
  const rnd = mulberry32(seed); let re = 0;
  for (let i = 0; i < n; i++) { for (let k = 0; k < s; k++) { if (rnd() < p) { re++; break; } } }
  return { re, div: n - re, n, p, s, seed };
}
function runToy() {
  const p = clamp(parseFloat(state.drafts['toy-p'] ?? 0.15) || 0, 0, 1), s = clamp(parseInt(state.drafts['toy-s'] ?? 12, 10) || 1, 1, 100), n = clamp(parseInt(state.drafts['toy-r'] ?? 200, 10) || 1, 1, 5000), seed = parseInt(state.drafts['toy-seed'] ?? 42, 10) || 0;
  state.toyOut = toyModel(p, s, n, seed);
}

/* ---------- experiment record (versioned; source-backed history separated from imagined steps) ---------- */
function sourceRefsOf(c, scenes) {
  const ids = [...new Set(scenes.flatMap(s => s.refs.map(r => r.s)))];
  return ids.map(id => ({ id, title: SOURCES[id].title, status: SOURCES[id].status, url: SOURCES[id].url || null, pdfPages: id === 'book' ? pagesStr(scenes.flatMap(s => s.refs.filter(r => r.s === 'book' && r.pdf).map(r => r.pdf))) : null }));
}
function expFromBranch(c, bp, b, note, kind) {
  const sc = c.scenes[bp.scene];
  return {
    id: uid(), schemaVersion: SCHEMA_VERSION, created: Date.now(), kind, hypothetical: true,
    label: { tr: 'Varsayımsal senaryo', en: 'Hypothetical scenario' },
    caseId: c.id, caseTitle: tx(c.title), bpId: bp.id, branchId: b.id, branchTitle: tx(b.title), sceneId: sc.id,
    divergence: { sceneId: sc.id, date: tx(sc.date), place: tx(sc.place) },
    question: bp.q ? tx(bp.q) : '', changedCondition: tx(bp.change), heldConstant: (b.constants || []).map(tx),
    firstEffect: tx(b.firstEffect), amplifiers: (b.amp || []).map(tx), limiters: (b.lim || []).map(tx), assumptions: [tx(b.extra)].filter(Boolean), whyUncertain: tx(b.why),
    outcome: b.reconverge ? 'reconverges' : 'open',
    steps: branchSteps(b, bp).map(s => ({ text: tx(s.t), hypothetical: s.d !== 'same' })),
    sharedHistory: c.scenes.slice(0, bp.scene).map(s => ({ sceneId: s.id, date: tx(s.date), place: tx(s.place), sourced: true, sourceRefs: s.refs.map(r => ({ id: r.s, title: SOURCES[r.s].title, pdfPage: r.pdf || null, status: SOURCES[r.s].status })) })),
    sourceRefs: sourceRefsOf(c, c.scenes.slice(0, bp.scene + 1)),
    personalNote: note || ''
  };
}
