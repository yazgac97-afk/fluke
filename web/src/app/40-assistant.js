/* ---------- Atlas Assistant ----------
   Local provider: works offline from the first launch, answers only from the selected structured content.
   Remote provider: optional, behind a server boundary (server/atlas-assistant-server.mjs). The client never holds a
   provider key. Every remote send is previewed (destination + exact outgoing data) and needs explicit approval. */
const chatMode = () => state.view === 'practice' ? 'social' : state.view === 'atlas' ? (state.stageTab === 'causes' ? 'edge' : state.stageTab === 'alt' ? 'branch' : 'case') : state.view;
const chatStore = () => (state.view === 'practice' ? state.pchat : state.chat);
function ctxItems() {
  const items = []; const off = state.chat.off;
  if (state.view === 'atlas' && !state.coverageFull) {
    const c = cur(); if (c && !off['case:' + c.id]) items.push({ key: 'case:' + c.id, kind: 'case', label: t('ctxCase') + ': ' + tx(c.title) });
    const sc = curScene(); if (sc && !off['scene:' + c.id + sc.id]) items.push({ key: 'scene:' + c.id + sc.id, kind: 'scene', label: t('ctxScene') + ': ' + tx(sc.date) });
    if (sc && state.hlClaim != null && sc.claims[state.hlClaim] && !off['claim:' + sc.id + state.hlClaim]) items.push({ key: 'claim:' + sc.id + state.hlClaim, kind: 'claim', label: t('ctxClaim') + ': ' + trunc(tx(sc.claims[state.hlClaim].t), 50) });
    if (c && state.stageTab === 'alt' && c.branchPoints && c.branchPoints.length) { const bp = c.branchPoints.find(x => x.id === state.bpId) || c.branchPoints[0]; if (!off['bp:' + bp.id + c.id]) items.push({ key: 'bp:' + bp.id + c.id, kind: 'branch', label: t('ctxScenario') + ': ' + trunc(tx(bp.q), 60) }); }
    if (c && state.edgeId && c.causes && !off['edge:' + c.id + state.edgeId]) { const e = c.causes.edges.find(x => x.id === state.edgeId); if (e) items.push({ key: 'edge:' + c.id + state.edgeId, kind: 'edge', label: t('ctxEdge') + ': ' + tx(c.causes.nodes.find(n => n.id === e.a).n) + ' → ' + tx(c.causes.nodes.find(n => n.id === e.b).n) }); }
  }
  if (state.view === 'concepts' && !off['lab:' + state.concept.tab]) items.push({ key: 'lab:' + state.concept.tab, kind: 'lab', label: t('ctxLab') + ': ' + t('c_' + state.concept.tab) });
  if (state.view !== 'practice') state.chat.noteCtx.forEach(id => { const n = state.notes.find(x => x.id === id); if (n) items.push({ key: 'note:' + id, kind: 'note', label: t('ctxNote') + ': ' + trunc(n.text, 40) }); });
  if (state.view === 'practice' && state.practice.ps && !off['practice']) items.push({ key: 'practice', kind: 'practice', label: t('ctxPractice') });
  return items;
}
/* exactly what a remote request would contain — shown to the user before any send */
function outboundPayload(question) {
  const keys = ctxItems().map(i => i.key); const p = { app: 'Fluke Atlas', appVersion: APP_VERSION, schemaVersion: SCHEMA_VERSION, mode: chatMode(), lang: state.lang, question: question || '', context: {} };
  if (state.view === 'practice') {
    const pr = state.practice; const last = [...pr.msgs].reverse().find(m => m.who === 'me');
    if (keys.includes('practice') && pr.ps) p.context.practice = { fictional: true, setting: t('set_' + pr.setting), situation: t(pr.ps.variant), lastUserLine: last ? last.text : '' };
    p.excluded = ['savedPracticeJournal', 'atlasNotes', 'bookText'];
    return p;
  }
  const c = cur(); const sc = curScene();
  if (c && keys.some(k => k.startsWith('case:'))) p.context.case = { id: c.id, title: tx(c.title), chapter: c.ch, type: c.type, sourceStatus: c.status, bookPdfPages: pagesStr(c.pdf) };
  if (sc && keys.some(k => k.startsWith('scene:'))) p.context.scene = { id: sc.id, date: tx(sc.date), place: tx(sc.place), knownThen: tx(sc.then), claims: sc.claims.map(cl => ({ label: cl.tag, text: tx(cl.t), sources: cl.s.map(id => ({ title: SOURCES[id].title, reviewState: SOURCES[id].status })) })) };
  if (sc && keys.some(k => k.startsWith('claim:'))) p.context.selectedClaim = state.hlClaim;
  if (c && keys.some(k => k.startsWith('edge:'))) { const e = c.causes.edges.find(x => x.id === state.edgeId); p.context.link = { id: e.id, from: tx(c.causes.nodes.find(n => n.id === e.a).n), to: tx(c.causes.nodes.find(n => n.id === e.b).n), label: e.tag, basis: tx(e.why), sources: e.s.map(srcTitle) }; }
  if (c && keys.some(k => k.startsWith('bp:'))) { const bp = c.branchPoints.find(x => x.id === state.bpId) || c.branchPoints[0]; p.context.scenario = { hypothetical: true, question: tx(bp.q), changedCondition: tx(bp.change), branches: bp.branches.map(b => ({ id: b.id, title: tx(b.title), extraAssumption: tx(b.extra), whyUncertain: tx(b.why) })) }; }
  if (state.view === 'concepts' && keys.some(k => k.startsWith('lab:'))) p.context.lab = labSummary();
  const notes = state.chat.noteCtx.map(id => state.notes.find(x => x.id === id)).filter(Boolean).map(n => ({ text: n.text, attachedTo: noteTargetLabel(n) })); if (notes.length) p.context.notes = notes;
  p.excluded = ['bookText', 'unselectedNotes', 'practiceSessions', 'unsavedHistory'];
  return p;
}
const CTX_ACTIONS = {
  scene: ['explainScene', 'qa_explain'], sources: ['compareClaims', 'qa_compare'], causes: ['edgeSupport', 'qa_edge'],
  alt: ['draftBranch', 'qa_branch'], notes: ['summarizeNotes', 'qa_notes'], concepts: ['explainLab', 'qa_lab'], practice: ['reflectReply', 'qa_reflect']
};
function ctxActionKey() {
  if (state.view === 'atlas') { if (state.coverageFull || !isPlayable(cur())) return null; if (state.rightTab === 'source' && state.inspectorFocus === 'sources') return 'sources'; return state.stageTab === 'causes' ? 'causes' : state.stageTab === 'alt' ? 'alt' : (state.hlClaim != null ? 'sources' : 'scene'); }
  return state.view === 'notes' ? 'notes' : state.view === 'concepts' ? 'concepts' : state.view === 'practice' ? 'practice' : null;
}
function curProv() { const d = state.drafts['chat-prov']; if (d === 'claude' && claudeReady()) return 'claude'; if (d === 'remote' && remoteReady()) return 'remote'; if (d === 'local') return 'local'; return claudeReady() ? 'claude' : 'local'; }
function remoteReady() { const r = state.remote || {}; return !!(r.enabled && /^https:\/\/|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(r.url || '')) && (state.view !== 'practice' || !!r.practice); }
function assistantHTML() {
  const store = chatStore(); const items = ctxItems(); const tr = TR();
  const ak = ctxActionKey(); const prov = curProv();
  const msgs = store.msgs.length ? store.msgs : [{ role: 'bot', segs: [{ text: state.view === 'practice' ? t('pchatIntro') : prov === 'claude' ? t('aiIntro') : t('demoIntro') }] }];
  const status = prov === 'claude' ? `<span class="pstat remote"><span aria-hidden="true">✦</span> ${esc(t('provClaude'))}</span>` : prov === 'remote' ? `<span class="pstat remote"><span aria-hidden="true">◆</span> ${esc(t('provRemote', (state.remote.url || '').replace(/^https?:\/\//, '').split('/')[0]))}</span>` : `<span class="pstat local"><span aria-hidden="true">●</span> ${esc(t('provLocal'))}</span>`;
  const seg = s => `<div class="seg-line">${s.tag ? tagBadge(s.tag, true) + ' ' : ''}<span class="usertext">${esc(s.text)}</span>${s.ref ? ` <span class="small muted">(${esc(s.ref)})</span>` : ''}${s.go ? ` <button class="linkbtn small" data-action="chat-go" data-go='${esc(JSON.stringify(s.go))}'>${esc(s.go.label)} →</button>` : ''}</div>`;
  const msgHTML = m => m.ai ? aiMsgHTML(m) : m.role === 'user' ? `<div class="msg user"><span class="usertext">${esc(m.text)}</span></div>`
    : `<div class="msg bot ${m.remote ? 'ai' : ''}">${m.remote ? `<div class="small ai-head"><span aria-hidden="true">◆</span> ${esc(t('aiRemoteLabel'))}</div>` : ''}${m.segs.map(seg).join('')}${m.action ? `<div class="row mt8"><button class="btn small" data-action="${m.action.act}">${esc(m.action.label)}</button></div>` : ''}</div>`;
  const err = store === state.chat && state.chat.error ? `<div class="msg err" role="alert"><strong>${esc(t('remoteErr_' + state.chat.error.kind))}</strong><div class="row mt8"><button class="btn small primary" data-action="chat-retry">${esc(t('retry'))}</button><button class="btn small" data-action="chat-local">${esc(t('useLocal'))}</button></div></div>` : '';
  const busy = store === state.chat && state.chat.busy ? `<div class="msg bot busy" role="status"><span class="spin" aria-hidden="true"></span> ${esc(t('remoteBusy'))} <button class="btn small" data-action="chat-cancel">${esc(t('cancel'))}</button></div>` : '';
  return `<div class="assistant">
    <div class="asst-top">${status}${ak ? `<button class="btn small ctxbtn" data-action="ctx-act" data-v="${ak}">${esc(t(CTX_ACTIONS[ak][1]))}</button>` : ''}</div>
    <div class="ctx-chips" aria-label="${esc(t('ctxTitle'))}"><span class="small muted">${esc(t('ctxTitle'))}:</span>${items.length ? items.map(i => `<span class="chip ck-${i.kind}"><span title="${esc(i.label)}">${esc(i.label)}</span><button data-action="ctx-off" data-key="${esc(i.key)}" aria-label="${esc(t('remove') + ': ' + i.label)}">✕</button></span>`).join('') : `<span class="small muted">${esc(t('ctxNone'))}</span>`}${Object.keys(state.chat.off).length ? `<button class="btn small" data-action="ctx-reset">↺ ${esc(t('ctxRestore'))}</button>` : ''}</div>
    <div class="msgs" aria-live="polite">${msgs.map(msgHTML).join('')}${busy}${err}</div>
    <div class="composer">
      <div class="row small"><span class="muted">${esc(t('provider'))}:</span><div class="seg" role="group" aria-label="${esc(t('provider'))}"><button class="btn small" data-action="chat-prov" data-v="claude" aria-pressed="${prov === 'claude'}" ${claudeReady() ? '' : 'disabled'} title="${esc(claudeReady() ? '' : t('aiNotSet'))}">Claude</button><button class="btn small" data-action="chat-prov" data-v="local" aria-pressed="${prov === 'local'}">${esc(t('p_local'))}</button><button class="btn small" data-action="chat-prov" data-v="remote" aria-pressed="${prov === 'remote'}" ${remoteReady() ? '' : 'disabled'} title="${esc(remoteReady() ? '' : t('remoteNotSet'))}">${esc(t('p_remote'))}</button></div>${claudeReady() ? '' : `<button class="linkbtn small" data-action="settings-open" data-v="assistant">${esc(t('aiSetup'))}</button>`}</div>
      ${prov === 'claude' ? `<details class="small"><summary>${esc(t('aiOutbound'))}</summary><pre class="outbound live">${esc(JSON.stringify(aiContext(state.drafts[state.view === 'practice' ? 'pchat' : 'chat'] || ''), null, 2))}</pre></details>` : ''}${prov === 'remote' ? `<details class="small"><summary>${esc(t('outboundLive'))}</summary><pre class="outbound live">${esc(JSON.stringify(outboundPayload(state.drafts[state.view === 'practice' ? 'pchat' : 'chat'] || ''), null, 2))}</pre></details>` : ''}
      <textarea data-draft="${state.view === 'practice' ? 'pchat' : 'chat'}" data-fk="chatbox" placeholder="${esc(t('chatPh'))}" aria-label="${esc(t('chatPh'))}">${esc(state.drafts[state.view === 'practice' ? 'pchat' : 'chat'] || '')}</textarea>
      <div class="row"><button class="btn primary" data-action="send" ${state.chat.busy || store.aiBusy ? 'disabled' : ''}>${esc(prov === 'remote' ? t('sendPreview') : t('send'))}</button>${store.msgs.length ? `<button class="btn small" data-action="ai-clear" ${store.aiBusy ? 'disabled' : ''}>${esc(t('aiClear'))}</button>` : ''}<span class="small muted grow">${esc(prov === 'claude' ? t('aiNote') : prov === 'local' ? t('localNote') : t('remoteNote'))}</span></div></div></div>`;
}

/* ---------- context actions answered locally from structured content ---------- */
function bookRef(c, sc) { return `${BOOK.author}, Fluke · ${t('pdfP')} ${sc ? scenePdf(sc) : pagesStr(c.pdf)}`; }
function labSummary() {
  const k = state.concept.tab;
  if (k === 'sens') { const s = state.concept.sens || resetSens(); const n = s.a.length - 1; return { lab: 'sensitivity', rule: 'x_{n+1} = r x_n (1 - x_n)', r: s.r, x0A: s.x0, x0B: s.x0b, step: n, A: s.a[n], B: s.b[n], difference: Math.abs(s.a[n] - s.b[n]) }; }
  if (k === 'path') return { lab: 'pathDependence', choices: state.concept.path.slice() };
  return { lab: 'hindsight', stage: state.concept.hind.stage };
}
function localAction(key) {
  const tr = TR(); const c = cur(); const sc = curScene(); const segs = []; let action = null;
  if (key === 'explainScene' && sc) {
    segs.push({ text: `${tx(sc.date)} — ${tx(sc.place)}`, ref: bookRef(c, sc) });
    segs.push({ tag: 'event', text: tx(sc.observed), ref: bookRef(c, sc) });
    segs.push({ text: t('knewThen') + ' ' + tx(sc.then) });
    sc.claims.forEach((cl, i) => segs.push({ tag: cl.tag, text: tx(cl.t), go: { act: 'claim', scene: state.sceneIdx, i, label: t('openClaim') } }));
    segs.push({ text: t('explainLimit') });
  } else if (key === 'compareClaims' && sc) {
    const sel = state.hlClaim != null ? sc.claims[state.hlClaim] : sc.claims.find(x => x.dispute) || sc.claims.find(x => x.tag === 'conflict');
    if (!sel) { segs.push({ text: t('noConflictHere') }); sc.claims.forEach(cl => segs.push({ tag: cl.tag, text: tx(cl.t), ref: cl.s.map(srcTitle).map(v => trunc(v, 40)).join(' · ') })); }
    else if (sel.dispute) {
      segs.push({ tag: 'conflict', text: tx(sel.t) });
      if (sel.dispute.scope) segs.push({ text: tx(sel.dispute.scope) });
      sel.dispute.accounts.forEach((a, j) => segs.push({ text: `${String.fromCharCode(65 + j)}: ${tx(a.t)}`, ref: a.s.map(id => trunc(srcTitle(id), 46) + ' — ' + t('src_' + SOURCES[id].status)).join(' · ') }));
      segs.push({ text: t('openPoint') + ' ' + tx(sel.dispute.open) });
    } else { segs.push({ tag: sel.tag, text: tx(sel.t), ref: sel.s.map(id => trunc(srcTitle(id), 46) + ' — ' + t('src_' + SOURCES[id].status)).join(' · ') }); }
    segs.push({ text: t('noVerdict') });
  } else if (key === 'edgeSupport') {
    return localReply(tr ? 'Seçili bağlantının dayanağı ne?' : 'What is the basis of the selected link?');
  } else if (key === 'draftBranch' && c && c.branchPoints) {
    const bp = c.branchPoints.find(x => x.id === state.bpId) || c.branchPoints[0];
    segs.push({ text: t('draftIntro', tx(bp.q)) });
    segs.push({ tag: 'assume', text: t('draftWarn') });
    state._draftFor = bp.id; action = { act: 'cb-from-bp', label: t('openDraft') };
  } else if (key === 'summarizeNotes') {
    const ns = state.chat.noteCtx.map(id => state.notes.find(x => x.id === id)).filter(Boolean);
    if (!ns.length) segs.push({ text: t('selectNotesFirst') });
    else { segs.push({ text: t('notesSummaryHead', ns.length) }); ns.forEach(n => segs.push({ text: `${noteTargetLabel(n)} — ${trunc(n.text.replace(/\s+/g, ' '), 140)}` })); segs.push({ text: t('notesSummaryLimit') }); }
  } else if (key === 'explainLab') {
    const L0 = labSummary();
    if (L0.lab === 'sensitivity') segs.push({ text: t('labSensExplain', L0) });
    else if (L0.lab === 'pathDependence') segs.push({ text: L0.choices.length ? t('labPathExplain', L0.choices.length) : t('labPathStart') });
    else segs.push({ text: L0.stage ? t('labHindExplain') : t('labHindStart') });
    segs.push({ text: t('labMechanism') });
  } else if (key === 'reflectReply') {
    const pr = state.practice; const msgs = pr.msgs; const lastThem = [...msgs].reverse().find(m => m.who === 'them');
    if (!lastThem) segs.push({ text: t('reflectNone') });
    else { (lastThem.fb || []).forEach(f => segs.push({ text: (f.k === 'tip' ? '💡 ' : '✓ ') + f.t })); segs.push({ text: FB[state.lang].brief }); segs.push({ text: t('reflectPrivate') }); }
  } else segs.push({ text: t('ctxUnavailable') });
  return { segs, action };
}
function localReply(q) {
  const tr = state.lang === 'tr'; const ql = q.toLocaleLowerCase(state.lang);
  const has = re => re.test(ql);
  const c = cur(); const sc = curScene(); const mode = chatMode(); const ctx = ctxItems().map(i => i.key);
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
  if (has(/kapsam|kaç vaka|kaç olay|coverage|how many/)) { const cv = coverage(); segs.push({ text: t('cvSentence', cv) }); return { segs, sugg: [] }; }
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
    segs.push({ tag: e.tag, text: tx(e.why), ref: e.s.map(srcTitle).map(s => trunc(s, 50)).join(' · '), go: { act: 'edge', id: e.id, label: t('openLinkDetail') } });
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
    cl.forEach(({ x, s }) => segs.push({ tag: 'conflict', text: `${tx(s.date)}: ${tx(x.t)}`, ref: x.s.map(srcTitle).map(v => trunc(v, 40)).join(' · '), go: { act: 'claim', scene: c.scenes.indexOf(s), i: s.claims.indexOf(x), label: t('openClaim') } }));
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

/* ---------- providers ---------- */
const LocalProvider = { name: 'local', send(q) { return Promise.resolve(state.view === 'practice' ? practiceAdvice(q) : localReply(q)); } };
const RemoteProvider = {
  name: 'remote', timeoutMs: 30000, ctrl: null,
  /* server boundary: POST {payload} → {answer:[{text, label?}]}; the key lives only on the server */
  async send(payload) {
    const url = state.remote.url; this.ctrl = new AbortController(); const ctrl = this.ctrl;
    const to = setTimeout(() => ctrl.abort('timeout'), this.timeoutMs);
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: ctrl.signal, credentials: 'omit', cache: 'no-store' });
      if (!res.ok) throw Object.assign(new Error('http'), { kind: res.status === 429 ? 'busy' : 'http' });
      const data = await res.json();
      const parts = Array.isArray(data.answer) ? data.answer : typeof data.text === 'string' ? [{ text: data.text }] : null;
      if (!parts) throw Object.assign(new Error('format'), { kind: 'format' });
      /* plain text only; labels limited to the four evidence labels */
      return { remote: true, segs: parts.slice(0, 40).map(p => ({ text: String(p.text || '').slice(0, 4000), tag: TAGS.includes(p.label) ? p.label : undefined })) };
    } catch (e) {
      if (ctrl.signal.aborted) throw Object.assign(new Error('abort'), { kind: ctrl.signal.reason === 'timeout' ? 'timeout' : 'canceled' });
      throw Object.assign(e, { kind: e.kind || 'network' });
    } finally { clearTimeout(to); this.ctrl = null; }
  },
  cancel() { if (this.ctrl) this.ctrl.abort('canceled'); }
};
function practiceAdvice(q) {
  const tr = TR(); const ql = q.toLocaleLowerCase(state.lang); const segs = [];
  if (/kısa|short/.test(ql)) segs.push({ text: FB[state.lang].brief });
  else if (/bitir|kapan|ayrıl|end|leave|close/.test(ql)) segs.push({ text: tr ? 'Kısa ve sıcak bir kapanış yeter: "Tanıştığıma memnun oldum, iyi akşamlar." Karşı taraf gitmek istediğini söylediyse bu kapanış en doğru adımdır.' : 'A short, warm close is enough: "Nice to meet you, have a good evening." If the other person said they want to go, this is the right step.' });
  else segs.push({ text: tr ? 'Ortamdaki somut bir ayrıntıdan başlayan kısa bir selam ve açık uçlu bir soru iyi bir başlangıçtır; sonra cevabı dinleyip ondan bir takip sorusu çıkarabilirsin. Karşındakine alan bırakmak ve bir sınırı kabul etmek de pratiğin parçası.' : 'A short hello tied to something concrete in the setting plus an open question is a good start; then listen and build a follow-up. Giving the other person room and accepting a boundary are part of the practice too.' });
  segs.push({ text: t('reflectPrivate') });
  return { segs };
}
function pushBot(r) { const st = chatStore(); st.msgs.push({ role: 'bot', ...r }); }
function sendChat(q) {
  q = (q || '').trim(); if (!q) return;
  const dk = state.view === 'practice' ? 'pchat' : 'chat';
  const prov = curProv();
  if (prov === 'claude') { sendClaude(q, dk); return; }
  if (prov === 'remote') { state.chat.pending = { q, payload: outboundPayload(q), dest: state.remote.url, dk }; openDialog('remote'); return; }
  chatStore().msgs.push({ role: 'user', text: q });
  LocalProvider.send(q).then(r => { pushBot(r); delete state.drafts[dk]; saveDraftsSoon(); render(); scrollChat(); });
}
function approveRemote() {
  const p = state.chat.pending; if (!p) return;
  state.dialog = null; state.chat.busy = true; state.chat.error = null; state.chat.lastSent = p;
  chatStore().msgs.push({ role: 'user', text: p.q }); delete state.drafts[p.dk]; state.chat.pending = null; render();
  RemoteProvider.send(p.payload).then(r => { state.chat.busy = false; pushBot(r); render(); scrollChat(); },
    e => { state.chat.busy = false; state.chat.error = { kind: ['timeout', 'canceled', 'busy', 'format', 'http'].includes(e.kind) ? e.kind : 'network' }; if (e.kind === 'canceled') state.drafts[p.dk] = p.q; render(); });
}
function scrollChat() { const m = $('.inspector .msgs') || $('.drawer .msgs'); if (m) m.scrollTop = m.scrollHeight; }
function remotePreviewHTML() {
  const p = state.chat.pending; if (!p) return '';
  return `<h2 id="dlg-title">${esc(t('remoteTitle'))}</h2>
    <p class="small">${esc(t('remoteDest'))}: <code>${esc(p.dest)}</code></p>
    <p class="small muted">${esc(t('remoteWhat'))}</p>
    <pre class="outbound" tabindex="0" aria-label="${esc(t('outbound'))}">${esc(JSON.stringify(p.payload, null, 2))}</pre>
    <p class="small muted">${esc(t('remoteExcluded'))}</p>
    <div class="row dlg-actions"><button class="btn" data-action="remote-cancel">${esc(t('cancelNothingSent'))}</button><span class="spacer"></span><button class="btn primary" data-action="remote-approve">${esc(t('approveSend'))}</button></div>`;
}
const suggestions = () => [];
