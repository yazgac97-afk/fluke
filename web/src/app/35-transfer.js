/* ---------- export / import (versioned transfer file; validated before applying) ----------
   One file moves personal data between the browser edition, Windows and Android (each keeps its own storage).
   Included: notes, saved experiments, and — only when chosen — the private practice journal; plus UI settings. */
function buildTransfer(withPractice) {
  return {
    format: 'fluke-atlas-transfer', schemaVersion: SCHEMA_VERSION, app: 'Fluke Atlas', appVersion: APP_VERSION, platform: Platform.kind, exportedAt: new Date().toISOString(),
    labels: { experiments: 'Varsayımsal senaryo / Hypothetical scenario', note: 'Kişisel notlar düz metindir; özgün dilinde saklanır. / Personal notes are plain text, kept in their original language.' },
    settings: { lang: state.lang, theme: state.theme },
    notes: state.notes, experiments: state.exps, practiceJournal: withPractice ? state.journal : undefined
  };
}
async function exportTransfer() {
  const withP = state.drafts['x-practice'] === '1';
  const stamp = new Date().toISOString().slice(0, 10);
  const r = await Platform.saveFile(`fluke-atlas-${stamp}.json`, JSON.stringify(buildTransfer(withP), null, 2));
  if (r.ok) toast(t('exported') + (r.where && r.where !== 'download' && r.where !== 'share' ? ': ' + r.where : ''), 'ok'); else if (!r.canceled) toast(t('exportFail'), 'err');
}
const isStr = (v, max) => typeof v === 'string' && v.length <= max;
const okId = v => isStr(v, 80) && /^[\w.-]+$/.test(v);
function cleanNote(n) {
  if (!n || !okId(n.id) || !isStr(n.text, 200000) || typeof n.created !== 'number') return null;
  const tg = n.target && typeof n.target === 'object' ? n.target : { type: 'general' };
  if (!NOTE_TYPES.includes(tg.type)) return null;
  const target = { type: tg.type };
  if (tg.type !== 'general') { if (!okId(tg.caseId)) return null; target.caseId = tg.caseId; }
  if (tg.type === 'scene') { if (!okId(tg.sceneId)) return null; target.sceneId = tg.sceneId; }
  if (tg.type === 'branch') { if (!okId(tg.bpId) || !isStr(tg.branchId, 20)) return null; target.bpId = tg.bpId; target.branchId = tg.branchId; }
  return { id: n.id, schemaVersion: SCHEMA_VERSION, text: n.text, created: n.created, updated: typeof n.updated === 'number' ? n.updated : n.created, target };
}
function cleanExp(x) {
  if (!x || !okId(x.id) || !okId(x.caseId) || !isStr(x.branchTitle || '', 2000) || typeof x.created !== 'number') return null;
  const arr = a => (Array.isArray(a) ? a.filter(v => typeof v === 'string').map(v => v.slice(0, 4000)) : []);
  const s = v => (typeof v === 'string' ? v.slice(0, 8000) : '');
  return {
    id: x.id, schemaVersion: SCHEMA_VERSION, created: x.created, kind: x.kind === 'custom' ? 'custom' : 'branch', hypothetical: true, label: { tr: 'Varsayımsal senaryo', en: 'Hypothetical scenario' },
    caseId: x.caseId, caseTitle: s(x.caseTitle), bpId: s(x.bpId), branchId: s(x.branchId), branchTitle: s(x.branchTitle), sceneId: s(x.sceneId || (x.divergence && x.divergence.sceneId)),
    divergence: { sceneId: s(x.divergence && x.divergence.sceneId), date: s(x.divergence && x.divergence.date), place: s(x.divergence && x.divergence.place) },
    question: s(x.question), changedCondition: s(x.changedCondition), heldConstant: arr(x.heldConstant), firstEffect: s(x.firstEffect), amplifiers: arr(x.amplifiers), limiters: arr(x.limiters),
    assumptions: arr(x.assumptions), whyUncertain: s(x.whyUncertain), outcome: x.outcome === 'reconverges' ? 'reconverges' : 'open',
    steps: Array.isArray(x.steps) ? x.steps.filter(v => v && typeof v.text === 'string').map(v => ({ text: v.text.slice(0, 4000), hypothetical: v.hypothetical !== false })) : [],
    sharedHistory: Array.isArray(x.sharedHistory) ? x.sharedHistory.slice(0, 200) : [], sourceRefs: Array.isArray(x.sourceRefs) ? x.sourceRefs.slice(0, 200) : [], personalNote: s(x.personalNote)
  };
}
function cleanJournal(j) {
  if (!j || !okId(j.id) || typeof j.created !== 'number' || !SETTINGS[j.setting]) return null;
  const s = v => (typeof v === 'string' ? v.slice(0, 8000) : '');
  return { id: j.id, created: j.created, setting: j.setting, goal: s(j.goal), completed: !!j.completed, r1: s(j.r1), r2: s(j.r2), r3: s(j.r3), tried: j.tried && typeof j.tried === 'object' ? Object.fromEntries(Object.entries(j.tried).filter(([k, v]) => /^g_\w+$/.test(k)).map(([k, v]) => [k, !!v])) : {}, transcript: Array.isArray(j.transcript) ? j.transcript.filter(m => m && typeof m.text === 'string').slice(0, 400).map(m => ({ who: m.who === 'me' ? 'me' : 'them', text: m.text.slice(0, 4000) })) : [] };
}
/* parse + validate; returns a preview, never touches stored data */
function parseImport(name, text) {
  let doc; try { doc = JSON.parse(text); } catch (e) { return { name, error: 'json' }; }
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return { name, error: 'shape' };
  if (doc.format && doc.format !== 'fluke-atlas-transfer') return { name, error: 'shape' };
  if (typeof doc.schemaVersion === 'number' && doc.schemaVersion > SCHEMA_VERSION) return { name, error: 'newer' };
  const inc = { notes: doc.notes, exps: doc.experiments, journal: doc.practiceJournal || doc.journal };
  if (![inc.notes, inc.exps, inc.journal].some(Array.isArray)) return { name, error: 'empty' };
  const cleaners = { notes: cleanNote, exps: cleanExp, journal: cleanJournal };
  const out = { name, meta: { platform: doc.platform || (doc.version === 'html-prototype-1' ? 'html-prototype' : '?'), exportedAt: doc.exportedAt || '?' }, items: {}, counts: {}, skipped: 0, mode: 'keep' };
  for (const k of ['notes', 'exps', 'journal']) {
    const arr = Array.isArray(inc[k]) ? inc[k] : []; const cleaned = [];
    arr.forEach(x => { const c = cleaners[k](x); if (c) cleaned.push(c); else out.skipped++; });
    const have = new Map(state[k].map(x => [x.id, x]));
    const cmpKey = x => JSON.stringify(k === 'notes' ? [x.text, x.target] : k === 'exps' ? [x.caseId, x.branchTitle, x.changedCondition, x.personalNote, x.created] : [x.created, x.setting, x.r1, x.goal]);
    const c = { incoming: cleaned.length, new: 0, same: 0, collide: 0 };
    cleaned.forEach(x => { const h = have.get(x.id); x._st = !h ? 'new' : cmpKey(h) === cmpKey(x) ? 'same' : 'collide'; c[x._st]++; });
    out.items[k] = cleaned; out.counts[k] = c;
  }
  return out;
}
async function applyImport() {
  const p = state.importPreview; if (!p || p.error) return;
  const before = { notes: state.notes.slice(), exps: state.exps.slice(), journal: state.journal.slice() };
  for (const k of ['notes', 'exps', 'journal']) {
    for (const x of p.items[k]) {
      const st = x._st; delete x._st;
      if (st === 'new') state[k].push(x);
      else if (st === 'collide' && p.mode === 'copy') state[k].push({ ...x, id: uid(), importedCopyOf: x.id });
    }
  }
  let ok = true;
  for (const k of ['notes', 'exps', 'journal']) { if (JSON.stringify(state[k]) !== JSON.stringify(before[k])) { if (!(await persist(k, state[k]))) { ok = false; break; } } }
  if (!ok) { state.notes = before.notes; state.exps = before.exps; state.journal = before.journal; for (const k of ['notes', 'exps', 'journal']) await Store.set(k, before[k]); return; }
  state.importPreview = null; state.dialog = null; toast(t('importDone'), 'ok'); render();
}
async function startImport() {
  const r = await Platform.openFile();
  if (!r || !r.ok) { if (r && r.tooBig) toast(t('importErr_big'), 'err'); return; }
  state.importPreview = parseImport(r.name || 'import.json', r.text);
  openDialog('import');
}
