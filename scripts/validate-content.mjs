// Content validation gate (CI and `npm run validate`). Exit code 1 on any error.
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { loadContent, appSource, root } from './load-content.mjs';
const { CHAPTERS, SOURCES, CASES, UI } = loadContent();
const errors = []; const warn = [];
const E = (m) => errors.push(m);
const L = (o, where) => { if (!o || typeof o !== 'object' || !String(o.tr || '').trim() || !String(o.en || '').trim()) E(`${where}: missing TR/EN text`); };
const TAGS = ['event', 'klaas', 'assume', 'conflict'];
const SRC_STATES = ['book', 'cited', 'snippet', 'read', 'conflict', 'unreadable', 'inaccessible'];
const CASE_STATES = ['checked', 'conflict', 'book', 'author', 'na'];
const TYPES = ['historical', 'natural', 'thought', 'hypothetical', 'fiction'];
const DATE_NOTES = ['approx', 'disputed', 'unknown'];

// sources
for (const [id, s] of Object.entries(SOURCES)) {
  if (!/^[\w-]+$/.test(id)) E(`source ${id}: bad id`);
  if (!SRC_STATES.includes(s.status)) E(`source ${id}: unknown review state ${s.status}`);
  if (s.url && !/^https:\/\//.test(s.url)) E(`source ${id}: url must be https`);
  if (s.reviewedAt && !/^\d{4}-\d{2}-\d{2}$/.test(s.reviewedAt)) E(`source ${id}: reviewedAt must be YYYY-MM-DD`);
}
// cases
const caseIds = new Set();
for (const c of CASES) {
  const w = `case ${c.id}`;
  if (caseIds.has(c.id)) E(`${w}: duplicate case id`); caseIds.add(c.id);
  if (!/^[a-z0-9-]+$/.test(c.id)) E(`${w}: id must be kebab-case`);
  if (!TYPES.includes(c.type)) E(`${w}: unknown type`);
  if (!CHAPTERS[c.ch - 1]) E(`${w}: unknown chapter ${c.ch}`);
  if (!CASE_STATES.includes(c.status)) E(`${w}: unknown status ${c.status}`);
  if (!Array.isArray(c.pdf) || !c.pdf.length) E(`${w}: no PDF pages`);
  else { const ch = CHAPTERS[c.ch - 1]; if (ch && !c.pdf.some(p => p >= ch.pdf[0] && p <= ch.pdf[1])) E(`${w}: no PDF page inside chapter ${c.ch}`); }
  L(c.title, `${w}.title`); L(c.summary, `${w}.summary`);
  if (!c.scenes || c.scenes.length < 2) { if (c.type === 'historical' || c.type === 'natural') { if (!c.pending) warn.push(`${w}: inventory record without pending note`); } continue; }
  const sceneIds = new Set();
  c.scenes.forEach((s, i) => {
    const ws = `${w} scene ${s.id || i}`;
    if (!s.id || sceneIds.has(s.id)) E(`${ws}: missing or duplicate scene id`); sceneIds.add(s.id);
    L(s.date, `${ws}.date`); L(s.place, `${ws}.place`); L(s.observed, `${ws}.observed`); L(s.then, `${ws}.then`); L(s.now, `${ws}.now`);
    if (!(typeof s.year === 'number' && isFinite(s.year)) && !DATE_NOTES.includes(s.dateNote)) E(`${ws}: needs a numeric year or dateNote approx/disputed/unknown`);
    if (s.dateNote && !DATE_NOTES.includes(s.dateNote)) E(`${ws}: bad dateNote`);
    if (!s.refs || !s.refs.some(r => r.s === 'book' && r.pdf)) E(`${ws}: needs a book/PDF page reference`);
    (s.refs || []).forEach(r => { if (!SOURCES[r.s]) E(`${ws}: unknown source ${r.s}`); });
    if (!s.claims || !s.claims.length) E(`${ws}: no claims`);
    (s.claims || []).forEach((cl, k) => {
      const wc = `${ws} claim ${k}`;
      if (!TAGS.includes(cl.tag)) E(`${wc}: unknown label ${cl.tag}`);
      L(cl.t, wc);
      if (!cl.s || !cl.s.length) E(`${wc}: no source link`);
      (cl.s || []).forEach(id => { if (!SOURCES[id]) E(`${wc}: unknown source ${id}`); });
      if (cl.rel) for (const [id, r] of Object.entries(cl.rel)) { if (!cl.s.includes(id)) E(`${wc}: rel for unlinked source ${id}`); if (!['supports', 'disputes', 'mentions', 'account'].includes(r)) E(`${wc}: bad relation ${r}`); }
      if (cl.dispute) {
        if (cl.tag !== 'conflict') E(`${wc}: dispute on a non-conflict claim`);
        L(cl.dispute.open, `${wc}.dispute.open`);
        if (!Array.isArray(cl.dispute.accounts) || cl.dispute.accounts.length < 2) E(`${wc}: a dispute needs at least two accounts`);
        (cl.dispute.accounts || []).forEach((a, j) => { L(a.t, `${wc}.account ${j}`); if (!a.s || !a.s.length) E(`${wc}.account ${j}: no source`); (a.s || []).forEach(id => { if (!cl.s.includes(id)) E(`${wc}.account ${j}: source ${id} not linked to the claim`); }); });
      }
    });
  });
  if (c.causes) {
    const nodes = new Set();
    c.causes.nodes.forEach(n => { if (nodes.has(n.id)) E(`${w}: duplicate node ${n.id}`); nodes.add(n.id); L(n.n, `${w} node ${n.id}`); if (!['bg', 'decision', 'chance', 'outcome'].includes(n.kind)) E(`${w} node ${n.id}: bad kind`); if (n.scene != null && !c.scenes[n.scene]) E(`${w} node ${n.id}: scene ${n.scene} missing`); });
    const eids = new Set();
    c.causes.edges.forEach(e => {
      if (eids.has(e.id)) E(`${w}: duplicate edge ${e.id}`); eids.add(e.id);
      if (!nodes.has(e.a) || !nodes.has(e.b)) E(`${w} edge ${e.id}: points to a missing node`);
      if (!TAGS.includes(e.tag)) E(`${w} edge ${e.id}: missing evidence category`);
      L(e.why, `${w} edge ${e.id}.why`);
      if (!e.s || !e.s.length) E(`${w} edge ${e.id}: no source`); (e.s || []).forEach(id => { if (!SOURCES[id]) E(`${w} edge ${e.id}: unknown source ${id}`); });
    });
  }
  const bpIds = new Set();
  (c.branchPoints || []).forEach(bp => {
    const wb = `${w} branch point ${bp.id}`;
    if (bpIds.has(bp.id)) E(`${wb}: duplicate`); bpIds.add(bp.id);
    if (!c.scenes[bp.scene]) E(`${wb}: scene ${bp.scene} missing`);
    L(bp.q, `${wb}.q`); L(bp.change, `${wb}.change`);
    const bids = new Set();
    (bp.branches || []).forEach(b => {
      const wbr = `${wb} branch ${b.id}`;
      if (!b.id || bids.has(b.id)) E(`${wbr}: missing or duplicate id`); bids.add(b.id);
      L(b.title, `${wbr}.title`); L(b.extra, `${wbr}.extra (assumption)`); L(b.why, `${wbr}.why (uncertainty)`); L(b.firstEffect, `${wbr}.firstEffect`);
    });
    if ((bp.branches || []).length < 2) E(`${wb}: needs at least two branches`);
  });
}
// regression locks: disputes the product must keep visible
const kyoto = CASES.find(c => c.id === 'kyoto-kokura-1945');
if (!kyoto.scenes.find(s => s.id === 'k1').claims.some(c => c.dispute)) E('Kyoto date dispute (k1) must stay a dispute');
if (!kyoto.scenes.find(s => s.id === 'k8').claims.some(c => c.dispute && /visib|görüş/i.test(c.t.en + c.t.tr))) E('Kokura visibility dispute (k8) must stay a dispute');
if (kyoto.causes.edges.find(e => e.a === 'visit' && e.b === 'objection').tag !== 'klaas') E('Kyoto visit → objection must stay labelled as Klaas\'s interpretation');
for (const id of ['jansen-1905', 'dome-plot', 'bloch-1944', 'whitman-1966']) { const c = CASES.find(x => x.id === id); if (!c) E(`sensitive record ${id} missing`); else { if (c.scenes && c.scenes.length >= 2) E(`sensitive record ${id} must stay inventory-only until its format is chosen`); if (!c.sensitive) E(`sensitive record ${id} lost its contextual label`); } }
// translation keys
const tr = UI.tr, en = UI.en;
for (const k of Object.keys(tr)) if (!(k in en)) E(`i18n: "${k}" missing in EN`);
for (const k of Object.keys(en)) if (!(k in tr)) E(`i18n: "${k}" missing in TR`);
const app = appSource();
for (const m of app.matchAll(/\bt\('([A-Za-z0-9_-]+)'[,)]/g)) if (!(m[1] in tr)) E(`i18n: key "${m[1]}" used in code but not defined`);
const concepts = new Set(CASES.flatMap(c => (c.concepts || []).filter(Boolean)));
const dyn = { tag_: TAGS, tagS_: TAGS, src_: Object.values(SOURCES).map(s => s.status), st_: CASE_STATES, t_: TYPES, k_: ['bg', 'decision', 'chance', 'outcome'], cn_: [...concepts], rs_: ['noScenes', 'noReview', 'noBranches', 'hold'], sty_: ['event', 'scene', 'person', 'place', 'concept', 'chapter', 'source'], theme_: ['system', 'dark', 'light', 'contrast'], date_: ['approx', 'disputed', 'unknown'], rel_: ['supports', 'disputes', 'account', 'mentions'], edgeCat_: TAGS, edgeUnc_: TAGS, imp_: ['notes', 'exps', 'journal'], importErr_: ['json', 'shape', 'newer', 'empty', 'big'], remoteErr_: ['timeout', 'canceled', 'busy', 'format', 'http', 'network'], plat_: ['web', 'windows', 'android'], cs_: ['sens', 'path', 'hind'], c_: ['sens', 'path', 'hind'], set_: ['friends', 'book', 'workshop'], nt_: ['general', 'case', 'scene', 'branch'], v_: ['random', 'open', 'brief', 'busy', 'leaving'], qa_: ['explain', 'compare', 'edge', 'branch', 'notes', 'lab', 'reflect'] };
for (const [p, vals] of Object.entries(dyn)) for (const v of vals) if (!(p + v in tr)) E(`i18n: dynamic key "${p + v}" missing`);
// coverage computed from data
const hist = CASES.filter(c => c.type === 'historical' || c.type === 'natural');
const playable = CASES.filter(c => c.scenes && c.scenes.length >= 2);
const byType = {}; CASES.forEach(c => { byType[c.type] = (byType[c.type] || 0) + 1; });
const srcStatus = {}; Object.values(SOURCES).forEach(s => { srcStatus[s.status] = (srcStatus[s.status] || 0) + 1; });
const cov = {
  chapters: CHAPTERS.filter(c => c.scanned).length, records: CASES.length, byType, historicalEvents: hist.length,
  playable: playable.length, playableHistorical: hist.filter(c => c.scenes && c.scenes.length >= 2).length, scenes: playable.reduce((n, c) => n + c.scenes.length, 0),
  causalLinks: CASES.reduce((n, c) => n + (c.causes ? c.causes.edges.length : 0), 0),
  branchPoints: CASES.reduce((n, c) => n + (c.branchPoints || []).length, 0), branches: CASES.reduce((n, c) => n + (c.branchPoints || []).reduce((m, b) => m + b.branches.length, 0), 0),
  sources: Object.keys(SOURCES).length, sourceReview: srcStatus,
  checked: CASES.filter(c => c.status === 'checked').length, conflict: CASES.filter(c => c.status === 'conflict').length, awaitingSourceCheck: hist.filter(c => c.status === 'book').length,
  structuredDisputes: CASES.reduce((n, c) => n + (c.scenes || []).reduce((m, s) => m + s.claims.filter(x => x.dispute).length, 0), 0)
};
mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist', 'coverage.json'), JSON.stringify(cov, null, 2));
warn.forEach(m => console.log('warn  ' + m));
if (errors.length) { errors.forEach(m => console.log('ERROR ' + m)); console.log(`\n${errors.length} error(s)`); process.exit(1); }
console.log('content valid:', JSON.stringify(cov));
