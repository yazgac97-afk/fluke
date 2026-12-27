/* ---------- events (one delegated handler per event type) ---------- */
function openInspector(tab) {
  state.rightTab = tab;
  if (inspectorMode() === 'drawer') { state.drawer = 'inspector'; Platform.pushBack(); }
  else if (inspectorMode() === 'rail') { state.inspCollapsed = false; savePrefs(); }
}
function selectClaim(i) {
  const sc = curScene(); if (!sc || !sc.claims[i]) return;
  if (state.playing) pause(true);
  state.hlClaim = i;
  if (sc.claims[i].tag !== 'event' && state.know === 'then') { state.know = 'now'; announce(t('switchedToNow')); }
}
function setView(v) {
  if (!VIEWS.some(x => x[0] === v)) return;
  if (state.playing) pause(true);
  state.view = v; state.drawer = null; state.dialog = null; state.chat.error = null;
  render(); const c = $('#center'); if (c) c.focus({ preventScroll: true });
}
async function saveNoteFrom(dk, target) { if (await addNote(state.drafts[dk] || '', attachTarget(dk, target), dk)) { delete state.drafts['att-' + dk]; render(); } }
async function saveRemote() {
  const url = (state.drafts['r-url'] ?? state.remote.url ?? '').trim();
  if (url && !/^https:\/\/[^\s]+$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/[^\s]*$/i.test(url)) { toast(t('remoteUrlBad'), 'err'); return; }
  const r = { url, enabled: (state.drafts['r-enabled'] ?? (state.remote.enabled ? '1' : '0')) === '1' && !!url, practice: (state.drafts['r-practice'] ?? (state.remote.practice ? '1' : '0')) === '1' };
  if (await persist('remote', r)) { state.remote = r; ['r-url', 'r-enabled', 'r-practice'].forEach(k => delete state.drafts[k]); toast(t('saved'), 'ok'); render(); }
}
function chatGo(g) {
  if (!g) return;
  if (g.act === 'claim') { state.view = 'atlas'; if (typeof g.scene === 'number' && g.scene !== state.sceneIdx) goScene(g.scene); selectClaim(g.i); state.rightTab = 'source'; if (inspectorMode() === 'drawer') state.drawer = 'inspector'; render(); }
  else if (g.act === 'edge') { state.view = 'atlas'; state.stageTab = 'causes'; state.edgeId = g.id; if (state.playing) pause(true); if (inspectorMode() === 'drawer') state.drawer = null; render(); }
}
function onClick(e) {
  if (e.target.closest('.dialog') === null && state.dialog === 'menu' && !e.target.closest('.menu-pop') && !e.target.closest('[data-action="menu"]')) { state.dialog = null; render(); }
  const el = e.target.closest('[data-action]'); if (!el) return;
  const a = el.dataset.action, v = el.dataset.v, c = cur();
  if ((el.tagName === 'INPUT' && el.type !== 'button') || el.tagName === 'SELECT') return; /* handled in change */
  if (!['note-del', 'del-exp', 'j-del'].includes(a)) state.armedDelete = null;
  switch (a) {
    case 'view': setView(v); break;
    case 'menu': state.dialog = state.dialog === 'menu' ? null : 'menu'; render(); break;
    case 'settings-open': state.dialog = null; openDialog('settings'); if (v) setTimeout(() => { const s = document.getElementById('set-' + v); if (s) s.scrollIntoView({ block: 'start' }); }, 30); break;
    case 'dialog': openDialog(v); break;
    case 'dialog-close': closeDialog(); break;
    case 'search-open': state.dialog = null; openDialog('search'); setTimeout(() => { const i = $('#search-input'); if (i) { i.focus(); i.select(); } }, 10); break;
    case 'search-go': searchGo(+el.dataset.i); break;
    case 'insp-toggle': { const mode = inspectorMode(); const isOpen = mode === 'pane' || (mode === 'drawer' && state.drawer === 'inspector');
      if (isOpen && state.rightTab === v) { if (mode === 'pane') { state.inspCollapsed = true; savePrefs(); } else state.drawer = null; } else openInspector(v);
      if (state.dialog === 'menu') state.dialog = null; render(); break; }
    case 'insp-open': openInspector(v); render(); break;
    case 'insp-collapse': state.inspCollapsed = true; savePrefs(); render(); break;
    case 'insp-expand': state.inspCollapsed = false; savePrefs(); render(); break;
    case 'cat-collapse': state.catCollapsed = true; savePrefs(); render(); break;
    case 'cat-expand': state.catCollapsed = false; savePrefs(); render(); break;
    case 'drawer': if (v) { state.drawer = v; Platform.pushBack(); } else state.drawer = null; render(); break;
    case 'coverage-full': state.coverageFull = true; state.catTab = 'coverage'; state.drawer = null; pause(true); render(); break;
    case 'coverage-close': state.coverageFull = false; render(); break;
    case 'cv-sel': state.cvSel = el.dataset.id || null; render(); break;
    case 'cat-clear': state.q = ''; delete state.drafts.catq; state.type = 'all'; state.onlyPlayable = false; state.srcFilter = 'all'; state.chFilter = 'all'; render(); break;
    case 'cat-tab': state.catTab = v; render(); break;
    case 'ch-toggle': { const n = +el.dataset.n; const open = state.chOpen[n] === true || (state.chOpen[n] === undefined && c && c.ch === n); state.chOpen[n] = !open; render(); break; }
    case 'ch-all': CHAPTERS.forEach(ch => { state.chOpen[ch.n] = v === '1'; }); render(); break;
    case 'open-case': openCase(el.dataset.id); break;
    case 'scene-pick': state.dialog = null; goScene(+el.dataset.i); break;
    case 'tour-next': if ((state.tourStep || 0) >= 2) { state.tourDone = true; savePrefs(); } else state.tourStep = (state.tourStep || 0) + 1; render(); break;
    case 'tour-skip': state.tourDone = true; savePrefs(); render(); break;
    case 'tour-restart': state.tourDone = false; state.tourStep = 0; state.dialog = null; state.view = 'atlas'; state.coverageFull = false; savePrefs(); render(); break;
    case 'open-source': if (state.playing) pause(true); openInspector('source'); render(); break;
    case 'open-claim': selectClaim(+el.dataset.i); openInspector('source'); render(); break;
    case 'claim-hl': { const i = +el.dataset.i; if (state.hlClaim === i) state.hlClaim = null; else selectClaim(i); render(); break; }
    case 'edge-clear': state.edgeId = null; render(); break;
    case 'zoom': if (v === '0') { state.zoom = 1; state.pan = { x: 0, y: 0 }; } else state.zoom = clamp((state.zoom || 1) + (+v) * 0.35, 1, 3); render(); break;
    case 'pan': { const s = 60 / (state.zoom || 1); const d = { l: [-s, 0], r: [s, 0], u: [0, -s], d: [0, s] }[v]; state.pan = { x: state.pan.x + d[0], y: state.pan.y + d[1] }; render(); break; }
    case 'graph-reset': state.zoom = 1; state.pan = { x: 0, y: 0 }; state.edgeId = null; state.allLabels = false; render(); break;
    case 'all-labels': state.allLabels = !state.allLabels; render(); break;
    case 'edge-list': state.edgeList = !state.edgeList; render(); break;
    case 'theme': state.theme = v; savePrefs(); render(); break;
    case 'theme-flip': { const pair = { tm: 'tm-dark', 'tm-dark': 'tm', dark: 'light', light: 'dark', contrast: 'tm', system: 'tm' }; state.theme = pair[state.theme] || 'tm'; savePrefs(); render(); break; }
    case 'fs-step': { const steps = [14, 15, 16, 17, 18]; const i = steps.findIndex(x => x > state.fs); state.fs = i < 0 ? steps[0] : steps[i]; savePrefs(); render(); announce(t('textSize') + ': ' + state.fs + ' px'); break; }
    case 'lang': state.lang = v; SEARCH_INDEX = null; savePrefs(); render(); break;
    case 'toggle-play': state.playing ? pause() : play(); break;
    case 'prev': goScene(state.sceneIdx - 1); break;
    case 'next': goScene(state.sceneIdx + 1); break;
    case 'restart': goScene(0); break;
    case 'goto': goScene(+el.dataset.i); break;
    case 'goto-scene-tab': state.stageTab = 'scene'; if (state.playing) pause(true); goScene(+el.dataset.i); { const cen = $('#center'); if (cen) cen.scrollTop = 0; } break;
    case 'stage-tab': state.stageTab = v; render(); break;
    case 'know': state.know = v; render(); break;
    case 'right-tab': state.rightTab = v; render(); break;
    case 'edge': state.edgeId = state.edgeId === el.dataset.id && el.tagName !== 'BUTTON' ? null : el.dataset.id; if (state.playing) pause(true); render(); { const card = $('.edge-card'); if (card && el.tagName === 'BUTTON') card.scrollIntoView({ block: 'nearest' }); } break;
    case 'ask-edge': state.edgeId = el.dataset.id; if (state.playing) pause(true); openInspector('assistant'); pushLocal(localAction('edgeSupport')); break;
    case 'bp': state.bpId = el.dataset.id; state.cmp = null; state.altPane = 'hist'; render(); break;
    case 'alt-pane': state.altPane = v; render(); break;
    case 'save-scene-note': { const sc = curScene(); saveNoteFrom(el.dataset.dk, { type: 'scene', caseId: c.id, sceneId: sc.id }); break; }
    case 'save-case-note': saveNoteFrom(el.dataset.dk, { type: 'case', caseId: c.id }); break;
    case 'save-branch-note': saveNoteFrom(el.dataset.dk, { type: 'branch', caseId: c.id, bpId: el.dataset.bp, branchId: el.dataset.b }); break;
    case 'save-general-note': addNote(state.drafts['gnote'] || '', { type: 'general' }, 'gnote').then(ok => { if (ok) render(); }); break;
    case 'att-off': state.drafts['att-' + el.dataset.key] = 'off'; render(); break;
    case 'att-on': delete state.drafts['att-' + el.dataset.key]; render(); break;
    case 'note-edit': state.editNote = el.dataset.id; render(); break;
    case 'note-cancel': state.editNote = null; render(); break; /* edit text stays in the draft store until saved or the note is reopened */
    case 'note-save-edit': (async () => { const n = state.notes.find(x => x.id === el.dataset.id); if (!n) return; const dk = 'edit-' + n.id; const txt = state.drafts[dk] ?? n.text; if (!txt.trim()) { toast(t('emptyField'), 'err'); return; } const old = { text: n.text, updated: n.updated }; n.text = txt; n.updated = Date.now(); if (await persist('notes', state.notes)) { delete state.drafts[dk]; saveDraftsSoon(); state.editNote = null; toast(t('saved'), 'ok'); } else { n.text = old.text; n.updated = old.updated; } render(); })(); break;
    case 'note-del': (async () => { const id = el.dataset.id; if (state.armedDelete !== id) { state.armedDelete = id; render(); return; } const before = state.notes.slice(); const gone = state.notes.find(x => x.id === id); state.notes = state.notes.filter(x => x.id !== id); state.chat.noteCtx = state.chat.noteCtx.filter(x => x !== id); state.armedDelete = null; if (!(await persist('notes', state.notes))) state.notes = before; else toast(t('deleted'), 'info', { label: t('undo'), run: async () => { state.notes = state.notes.concat([gone]); if (!(await persist('notes', state.notes))) state.notes = state.notes.filter(x => x !== gone); render(); } }); render(); })(); break;
    case 'note-ctx': { const id = el.dataset.id; const i = state.chat.noteCtx.indexOf(id); if (i >= 0) state.chat.noteCtx.splice(i, 1); else state.chat.noteCtx.push(id); render(); break; }
    case 'note-goto': { const n = state.notes.find(x => x.id === el.dataset.id); if (!n) break; const tg = n.target; const cc = byId(tg.caseId); if (!cc) break; const si = tg.type === 'scene' && cc.scenes ? Math.max(0, cc.scenes.findIndex(s => s.id === tg.sceneId)) : 0; openCase(tg.caseId, si); if (tg.type === 'branch') { state.stageTab = 'alt'; state.bpId = tg.bpId; state.altPane = tg.branchId; } render(); break; }
    case 'nf-clear': ['nq', 'nf-type', 'nf-case', 'nf-tag', 'nf-from', 'nf-to'].forEach(k => delete state.drafts[k]); render(); break;
    case 'export-transfer': exportTransfer(); break;
    case 'import-open': startImport(); break;
    case 'import-apply': applyImport(); break;
    case 'save-exp': (async () => { const bp = c.branchPoints.find(x => x.id === el.dataset.bp); const b = bp.branches.find(x => x.id === el.dataset.b); const ek = el.dataset.ek; const x = expFromBranch(c, bp, b, state.drafts[ek] || '', 'branch'); state.exps.push(x); if (await persist('exps', state.exps)) { delete state.drafts[ek]; saveDraftsSoon(); toast(t('savedExp'), 'ok'); } else state.exps.pop(); render(); })(); break;
    case 'del-exp': (async () => { const id = el.dataset.id; if (state.armedDelete !== id) { state.armedDelete = id; render(); return; } const before = state.exps.slice(); state.exps = state.exps.filter(x => x.id !== id); state.expSel = state.expSel.filter(x => x !== id); state.armedDelete = null; if (!(await persist('exps', state.exps))) state.exps = before; render(); })(); break;
    case 'export-exps': exportExps(state.exps.filter(x => x.caseId === c.id), `fluke-atlas-senaryolar-${c.id}.json`); break;
    case 'export-one': exportExps(state.exps.filter(x => x.id === el.dataset.id), `fluke-atlas-senaryo-${el.dataset.id}.json`); break;
    case 'cb-preview': state.customPreview = true; if (!customBranchObj(c)) toast(t('emptyField'), 'err'); render(); break;
    case 'cb-draft': fillCustomDraft(c, state.drafts['cb-change'] || ''); render(); break;
    case 'cb-clear': Object.keys(state.drafts).filter(k => k.startsWith('cb-') && k !== 'cb-open').forEach(k => delete state.drafts[k]); state.customPreview = false; saveDraftsSoon(); render(); break;
    case 'cb-from-chat': state.view = 'atlas'; state.stageTab = 'alt'; state.drafts['cb-open'] = '1'; fillCustomDraft(c, state._lastBranchQ || ''); render(); break;
    case 'cb-from-bp': state.view = 'atlas'; state.stageTab = 'alt'; state.drafts['cb-open'] = '1'; state.drafts['cb-bp'] = state._draftFor || ''; fillCustomDraft(c, ''); render(); { const b = $('.builder'); if (b) b.scrollIntoView({ block: 'start' }); } break;
    case 'cb-save': (async () => { const o = customBranchObj(c); if (!o) { toast(t('emptyField'), 'err'); return; } const x = expFromBranch(c, o.bp, o.b, state.drafts['cb-note'] || '', 'custom'); state.exps.push(x); if (await persist('exps', state.exps)) toast(t('savedExp'), 'ok'); else state.exps.pop(); render(); })(); break;
    case 'toy-run': runToy(); render(); break;
    case 'toy-reset': ['toy-p', 'toy-s', 'toy-r', 'toy-seed'].forEach(k => delete state.drafts[k]); state.toyOut = null; render(); break;
    case 'ctx-off': { const k = el.dataset.key; if (k.startsWith('note:')) state.chat.noteCtx = state.chat.noteCtx.filter(x => 'note:' + x !== k); else state.chat.off[k] = true; render(); break; }
    case 'ctx-reset': state.chat.off = {}; render(); break;
    case 'ctx-act': if (curProv() === 'claude') sendClaude(t(CTX_ACTIONS[v][1]), state.view === 'practice' ? 'pchat' : 'chat'); else pushLocal(localAction(CTX_ACTIONS[v][0]), t(CTX_ACTIONS[v][1])); break;
    case 'send': sendChat(state.drafts[state.view === 'practice' ? 'pchat' : 'chat'] || ''); break;
    case 'ask': sendChat(el.dataset.q); break;
    case 'chat-prov': state.drafts['chat-prov'] = v; render(); break;
    case 'chat-go': { let g = null; try { g = JSON.parse(el.dataset.go); } catch (err) { } chatGo(g); break; }
    case 'chat-retry': { const p = state.chat.lastSent; state.chat.error = null; if (p) { chatStore().msgs.pop(); state.chat.pending = p; openDialog('remote'); } else render(); break; }
    case 'chat-local': { const p = state.chat.lastSent; state.chat.error = null; if (p) LocalProvider.send(p.q).then(r => { pushBot(r); render(); }); else render(); break; }
    case 'chat-cancel': RemoteProvider.cancel(); break;
    case 'remote-approve': approveRemote(); break;
    case 'remote-cancel': if (state.chat.pending) state.drafts[state.chat.pending.dk] = state.chat.pending.q; state.chat.pending = null; closeDialog(); toast(t('nothingSent'), 'info'); break;
    case 'remote-save': saveRemote(); break;
    case 'ai-key-save': aiKeySave(); break;
    case 'ai-key-del': aiKeyDel(); break;
    case 'ai-key-show': { const i = document.getElementById('aikey'); if (i) i.type = i.type === 'password' ? 'text' : 'password'; break; }
    case 'ai-stop': ClaudeProvider.cancel(); break;
    case 'ai-retry': aiRetry(el.dataset.mid); break;
    case 'ai-clear': { const st = chatStore(); if (!st.aiBusy) { st.msgs = []; if (st === state.chat) state.chat.error = null; render(); } break; }
    case 'ext': Platform.openExternal(el.dataset.url); break;
    case 'focus': { const f = document.getElementById(v); if (f) { f.scrollIntoView({ block: 'center' }); f.focus(); } break; }
    case 'concept-tab': stopSens(); state.concept.tab = v; render(); break;
    case 'sens-step': stepSens(); render(); break;
    case 'sens-run': toggleSensRun(); break;
    case 'sens-reset': stopSens(); resetSens(); render(); break;
    case 'sens-table': state.concept.table = !state.concept.table; render(); break;
    case 'path-pick': { const lvl = +el.dataset.lvl; state.concept.path = state.concept.path.slice(0, lvl); state.concept.path[lvl] = v; render(); break; }
    case 'path-back': state.concept.path = state.concept.path.slice(0, -1); render(); break;
    case 'path-reset': state.concept.path = []; state.concept.pathStopped = false; render(); break;
    case 'path-list': state.concept.pathList = !state.concept.pathList; render(); break;
    case 'hind-next': state.concept.hind = { stage: 1 }; render(); break;
    case 'hind-reveal': state.concept.hind = { stage: 2, g1: (state.drafts.h1 || '').trim(), g2: (state.drafts.h2 || '').trim() }; render(); break;
    case 'hind-reset': state.concept.hind = { stage: 0 }; ['h1', 'h2', 'h3'].forEach(k => delete state.drafts[k]); render(); break;
    case 'p-setting': state.practice.setting = v; render(); break;
    case 'p-start': startPractice(); render(); break;
    case 'p-say': practiceSay(state.drafts.ptext || ''); break;
    case 'p-hint': practiceHint(); break;
    case 'p-pause': state.practice.paused = true; render(); break;
    case 'p-resume': state.practice.paused = false; render(); break;
    case 'p-end': state.practice.active = false; state.practice.ended = true; render(); break;
    case 'p-continue': { const pr = state.practice; const x = pr.cmp.res[+el.dataset.i]; pr.compare = false; pr.ps = x.ps; pr.msgs.push({ who: 'me', text: pr.cmp.text }, { who: 'them', text: x.r.reply, fb: x.r.fb }); pr.steps = {}; Object.keys(x.r.flags).forEach(k => { if (x.r.flags[k]) pr.steps[k] = true; }); pr.cmp = null; render(); break; }
    case 'p-save': (async () => { const pr = state.practice; const j = { id: uid(), created: Date.now(), setting: pr.setting, goal: (state.drafts.pgoal || '').trim() || t(pr.goal), completed: pr.completed, r1: state.drafts.pr1 || '', r2: state.drafts.pr2 || '', r3: state.drafts.pr3 || '', tried: { ...pr.tried }, transcript: pr.msgs.filter(m => m.who !== 'sys').map(m => ({ who: m.who, text: m.text })) }; state.journal.push(j); if (await persist('journal', state.journal)) { exitPractice(); toast(t('saved'), 'ok'); } else state.journal.pop(); render(); })(); break;
    case 'p-exit': exitPractice(); render(); break;
    case 'j-del': (async () => { const id = el.dataset.id; if (state.armedDelete !== id) { state.armedDelete = id; render(); return; } const before = state.journal.slice(); state.journal = state.journal.filter(x => x.id !== id); state.armedDelete = null; if (!(await persist('journal', state.journal))) state.journal = before; render(); })(); break;
    case 'export-journal': Platform.saveFile('fluke-atlas-pratik-gunlugu.json', JSON.stringify({ format: 'fluke-atlas-transfer', schemaVersion: SCHEMA_VERSION, app: 'Fluke Atlas', exportedAt: new Date().toISOString(), practiceJournal: state.journal }, null, 2)).then(r => { if (r.ok) toast(t('exported'), 'ok'); }); break;
  }
}
function pushLocal(r, asked) { const st = chatStore(); if (asked) st.msgs.push({ role: 'user', text: asked }); st.msgs.push({ role: 'bot', ...r }); render(); scrollChat(); }
function closeDialog() { const ret = state._dlgReturn; state.dialog = null; if (state.chat.pending) state.chat.pending = null; render(); if (ret) { const el = document.querySelector(`[data-fk="${CSS.escape(ret)}"]`); if (el) el.focus(); } }
function searchGo(i) {
  const e = searchResults(state.search.q)[i]; if (!e) return; state.dialog = null; const A = e.act;
  if (A.a === 'open-case') openCase(A.id);
  else if (A.a === 'open-scene') { openCase(A.id, A.i); if (A.src) { openInspector('source'); render(); } }
  else if (A.a === 'open-chapter') { state.view = 'atlas'; state.coverageFull = false; state.catTab = 'cases'; CHAPTERS.forEach(ch => { state.chOpen[ch.n] = ch.n === A.n; }); state.chFilter = 'all'; if (catalogMode() === 'drawer') state.drawer = 'catalog'; else if (catalogMode() === 'rail') { state.catCollapsed = false; savePrefs(); } render(); }
}
function fillCustomDraft(c, text) {
  const tr = TR(); const bp = (c.branchPoints || []).find(x => x.id === state.drafts['cb-bp']); const si = bp ? bp.scene : state.sceneIdx; const sc = c.scenes[si];
  const change = text.replace(/[?？]/g, '').trim() || (bp ? tx(bp.change) + (tr ? ' (başka bir biçimde)' : ' (in another way)') : (tr ? `${tx(sc.date)} sahnesindeki tek bir koşul değişir.` : `One condition in the ${tx(sc.date)} scene changes.`));
  const D = state.drafts; const keep = (k, v) => { if (!(D[k] || '').trim()) D[k] = v; };
  D['cb-scene'] = String(si); keep('cb-change', change); keep('cb-title', tr ? 'Taslak dal' : 'Draft branch');
  keep('cb-const', c.scenes.slice(0, si).map(s => tx(s.date) + ': ' + trunc(tx(s.observed), 70)).join('\n') || (tr ? 'Bu sahneden önceki olaylar tarihsel olarak aynı kalır.' : 'Events before this scene stay as recorded.'));
  keep('cb-first', tr ? '[Varsayım] Değişikliğin ilk etkisi bu sahnedeki aktörlerin kararlarına yansır. Kaynaklar bu etkiyi belirtmez.' : '[Assumption] The change first shows in the decisions of this scene\'s actors. Sources do not state this effect.');
  keep('cb-amp', (sc.actors || []).slice(0, 2).map(a => (tr ? `${a} kararını değiştirirse` : `if ${a} decides differently`)).join('\n'));
  keep('cb-lim', tr ? 'Arka plan koşulları değişmeden kalır\nBaşka aktörlerin bağımsız kararları' : 'Background conditions stay the same\nOther actors\' independent decisions');
  keep('cb-extra', tr ? '[Varsayım] Bu dalın tutması için hangi ek koşulun gerektiğini buraya yazın.' : '[Assumption] Write the extra condition this branch needs.');
  keep('cb-why', tr ? 'Sonraki adımlar birçok etkileşime bağlıdır; tek bir sonuç türetilemez.' : 'Later steps depend on many interactions; no single outcome follows.');
  D['cb-open'] = '1'; state.customPreview = true; saveDraftsSoon();
}
const RERENDER_DRAFT = new Set(['catq', 'nq', '__search']);
function onInput(e) {
  const el = e.target;
  if (el.dataset.draft) {
    const k = el.dataset.draft; state.drafts[k] = el.value;
    if (k === 'catq') { state.q = el.value; render(); }
    else if (k === '__search') { state.search.q = el.value; state.search.sel = 0; render(); }
    else if (RERENDER_DRAFT.has(k) || el.dataset.rerender) render();
    else if ((k === 'chat') && $('.outbound.live')) { $('.outbound.live').textContent = JSON.stringify(outboundPayload(el.value), null, 2); }
    if (k !== '__search') saveDraftsSoon();
  }
  if (el.dataset.action === 'scrub') goScene(+el.value);
  if (el.dataset.action === 'sens-r') { const s = state.concept.sens || resetSens(); stopSens(); resetSens({ r: +el.value, x0: s.x0, x0b: s.x0b }); render(); }
}
function onChange(e) {
  const el = e.target; const a = el.dataset.action;
  if (el.dataset.draftCheck) { state.drafts[el.dataset.draftCheck] = el.checked ? '1' : '0'; saveDraftsSoon(); return; }
  if (el.dataset.draft && (el.tagName === 'SELECT' || el.type === 'date')) { state.drafts[el.dataset.draft] = el.value; saveDraftsSoon(); if (el.dataset.rerender) render(); return; }
  switch (a) {
    case 'only-playable': state.onlyPlayable = el.checked; render(); break;
    case 'cat-type-sel': state.type = el.value; render(); break;
    case 'cat-src-sel': state.srcFilter = el.value; render(); break;
    case 'cat-ch-sel': state.chFilter = el.value; render(); break;
    case 'mview': setView(el.value); break;
    case 'theme-sel': case 'set-theme': state.theme = THEMES.includes(el.value) ? el.value : 'dark'; savePrefs(); render(); break;
    case 'set-lang': state.lang = el.value === 'en' ? 'en' : 'tr'; SEARCH_INDEX = null; savePrefs(); render(); break;
    case 'set-motion': if (el.value === 'system') { state.motionExplicit = false; state.motion = sysReduce() ? 'reduced' : 'normal'; } else { state.motionExplicit = true; state.motion = el.value; } savePrefs(); render(); break;
    case 'speed': state.speed = +el.value; break;
    case 'imp-mode': if (state.importPreview) state.importPreview.mode = el.value; break;
    case 'cmp': { const bp = cur().branchPoints.find(x => x.id === el.dataset.bp); let ids = state.cmp && state.cmp.bp === bp.id ? [...state.cmp.ids] : bp.branches.slice(0, 2).map(b => b.id); if (el.checked) { ids.push(el.dataset.id); if (ids.length > 2) ids = ids.slice(-2); } else ids = ids.filter(x => x !== el.dataset.id); state.cmp = { bp: bp.id, ids }; render(); break; }
    case 'exp-sel': { const id = el.dataset.id; if (el.checked) { state.expSel.push(id); if (state.expSel.length > 2) state.expSel = state.expSel.slice(-2); } else state.expSel = state.expSel.filter(x => x !== id); render(); break; }
    case 'sens-x0': case 'sens-x0b': { const s = state.concept.sens || resetSens(); const val = parseFloat(el.value); if (!isNaN(val)) { stopSens(); resetSens({ r: s.r, x0: a === 'sens-x0' ? clamp(val, 0, 1) : s.x0, x0b: a === 'sens-x0b' ? clamp(val, 0, 1) : s.x0b }); } render(); break; }
    case 'p-goal': state.practice.goal = el.value; render(); break;
    case 'p-sit': state.practice.situation = el.value; break;
    case 'p-sitA': state.practice.sitA = el.value; break;
    case 'p-sitB': state.practice.sitB = el.value; break;
    case 'p-compare': state.practice.compare = el.checked; render(); break;
    case 'p-fb': state.practice.fb = el.checked; render(); break;
    case 'p-tried': state.practice.tried[el.dataset.v] = el.checked; break;
  }
}
function onToggle(e) {
  const d = e.target; if (d.tagName !== 'DETAILS' || !d.dataset.actionToggle) return;
  if (d.dataset.actionToggle === '__shared') state.sharedOpen = d.open; else state.drafts[d.dataset.actionToggle] = d.open ? '1' : '0';
}
/* Back: top dialog → drawer → within the workspace → (Android) leave the app. Drafts are already stored. */
function handleBack() {
  if (state.dialog) { if (state.dialog === 'remote' && state.chat.pending) { state.drafts[state.chat.pending.dk] = state.chat.pending.q; } closeDialog(); return true; }
  if (state.drawer) { state.drawer = null; render(); return true; }
  if (state.editNote) { state.editNote = null; render(); toast(t('draftKept'), 'info'); return true; }
  if (state.view === 'atlas' && state.coverageFull) { state.coverageFull = false; render(); return true; }
  if (state.view === 'atlas' && state.stageTab !== 'scene') { state.stageTab = 'scene'; render(); return true; }
  if (state.view !== 'atlas') { setView('atlas'); return true; }
  flushDrafts(); return false;
}
function trapFocus(e) {
  const dlg = $('.dialog') || $('.drawer'); if (!dlg) return;
  const f = [...dlg.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter(x => !x.disabled && x.offsetParent !== null);
  if (!f.length) return; const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
function onKey(e) {
  const tag = (e.target.tagName || '').toLowerCase();
  if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); openDialog('search'); setTimeout(() => { const i = $('#search-input'); if (i) { i.focus(); i.select(); } }, 10); return; }
  if (e.key === 'Escape') { if (state.dialog || state.drawer) { e.preventDefault(); handleBack(); } return; }
  if (e.key === 'Tab' && (state.dialog && state.dialog !== 'menu' || state.drawer)) { trapFocus(e); return; }
  if (state.dialog === 'search' && e.target.id === 'search-input') {
    const n = searchResults(state.search.q).length;
    if (e.key === 'ArrowDown') { e.preventDefault(); state.search.sel = Math.min(n - 1, state.search.sel + 1); render(); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); state.search.sel = Math.max(0, state.search.sel - 1); render(); return; }
    if (e.key === 'Enter') { e.preventDefault(); searchGo(state.search.sel); return; }
  }
  if (e.target.dataset && e.target.dataset.resizer && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); state.inspW = clamp(state.inspW + (e.key === 'ArrowLeft' ? 10 : -10), 300, 520); savePrefs(); render(); return; }
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && tag === 'textarea') { const k = e.target.dataset.draft; if (k === 'chat' || k === 'pchat') { sendChat(e.target.value); return; } if (k === 'ptext') { practiceSay(e.target.value); return; } }
  if (['input', 'textarea', 'select'].includes(tag) || e.target.isContentEditable || state.dialog || state.drawer) return;
  if (state.view !== 'atlas' || state.coverageFull || !isPlayable(cur())) return;
  if (e.key === ' ' && !['button', 'summary', 'a'].includes(tag)) { e.preventDefault(); state.playing ? pause() : play(); }
  else if (e.key === 'ArrowRight' && tag !== 'button') { e.preventDefault(); goScene(state.sceneIdx + 1); }
  else if (e.key === 'ArrowLeft' && tag !== 'button') { e.preventDefault(); goScene(state.sceneIdx - 1); }
  else if (e.key === 'Home') { e.preventDefault(); goScene(0); }
}
/* drag to resize the inspector; drag to pan the causes graph */
let drag = null;
function onPointerDown(e) {
  if (e.target.dataset && e.target.dataset.resizer) { drag = { kind: 'resize' }; e.target.setPointerCapture(e.pointerId); e.preventDefault(); return; }
  const gw = e.target.closest && e.target.closest('[data-pan]'); if (gw && !e.target.closest('[data-action]')) { const svg = gw.querySelector('svg'); const r = svg.getBoundingClientRect(); const vb = svg.viewBox.baseVal; drag = { kind: 'pan', x: e.clientX, y: e.clientY, px: state.pan.x, py: state.pan.y, k: vb.width / r.width, svg }; gw.setPointerCapture(e.pointerId); }
}
function onPointerMove(e) {
  if (!drag) return;
  if (drag.kind === 'resize') { state.inspW = clamp(window.innerWidth - e.clientX - 6, 300, 520); const ws = $('.workspace'); if (ws) ws.style.setProperty('--insp-w', state.inspW + 'px'); }
  else { state.pan = { x: drag.px - (e.clientX - drag.x) * drag.k, y: drag.py - (e.clientY - drag.y) * drag.k }; const vb = drag.svg.viewBox.baseVal; drag.svg.setAttribute('viewBox', `${state.pan.x} ${state.pan.y} ${vb.width} ${vb.height}`); }
}
function onPointerUp() { if (!drag) return; const k = drag.kind; drag = null; if (k === 'resize') savePrefs(); render(); }
