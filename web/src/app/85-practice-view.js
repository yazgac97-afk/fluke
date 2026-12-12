/* ---------- Meeting Practice workspace (separate from the atlas; private, explicit saving) ---------- */
const STEP_KEYS = [['greet', 'g_hello'], ['open', 'g_open'], ['follow', 'g_follow'], ['close', 'g_exit']];
const SICON = { friends: '☕', book: '📚', workshop: '🏺' };
function journalHTML() {
  const goals = ['g_hello', 'g_open', 'g_follow', 'g_exit']; const journal = state.journal;
  const counts = goals.map(g => ({ g, n: journal.filter(j => j.tried && j.tried[g]).length })); const maxC = Math.max(1, ...counts.map(c => c.n));
  return `<div class="col"><p class="small muted">🔒 ${esc(t('privacyNote'))}</p>
    <div class="bars">${counts.map(c => `<div class="barrow"><span class="small">${esc(t(c.g))}</span><span class="bar"><i style="width:${c.n / maxC * 100}%"></i></span><span class="small n">${c.n}</span></div>`).join('')}</div>
    <p class="small muted">${esc(t('pProgress'))}</p>
    ${journal.length ? journal.slice().reverse().map(j => `<article class="note"><div class="small muted">${esc(new Date(j.created).toLocaleString(state.lang))} · ${esc(t('set_' + j.setting))}${j.completed ? ' · ' + esc(t('pDone')) : ''}</div><div class="small"><strong>${esc(t('pGoal'))}:</strong> <span class="usertext">${esc(j.goal)}</span></div>${j.r1 ? `<div class="small usertext">${esc(j.r1)}</div>` : ''}${j.r2 ? `<div class="small usertext">${esc(j.r2)}</div>` : ''}${j.r3 ? `<div class="small usertext">${esc(j.r3)}</div>` : ''}<div class="row mt4"><span class="spacer"></span><button class="btn small danger" data-action="j-del" data-id="${j.id}">${esc(state.armedDelete === j.id ? t('delConfirm') : t('del'))}</button></div></article>`).join('') : `<div class="empty small">${esc(t('pNone'))}</div>`}
    ${journal.length ? `<button class="btn small" data-action="export-journal">${esc(t('exportJson'))}</button>` : ''}</div>`;
}
function practiceHTML() {
  const pr = state.practice; const goals = ['g_hello', 'g_open', 'g_follow', 'g_exit']; const sits = ['v_random', 'v_open', 'v_brief', 'v_busy', 'v_leaving'];
  let session = '';
  if (pr.active || pr.ended) {
    const s = SETTINGS[pr.setting]; const steps = pr.steps || {};
    const fbBlock = fb => (pr.fb && fb && fb.length ? `<details class="fbd" ${fb.some(f => f.k === 'tip') ? 'open' : ''}><summary>${esc(t('feedback'))} (${fb.length})</summary>${fb.map(f => `<div class="fb ${f.k === 'tip' ? 'tip' : ''}"><span aria-hidden="true">${f.k === 'tip' ? '💡' : '✓'}</span> ${esc(f.t)}</div>`).join('')}</details>` : '');
    let convo = pr.msgs.map(m => m.who === 'sys' ? `<div class="bubble sys">${esc(m.text)}</div>` : m.who === 'me' ? `<div class="bubble me usertext">${esc(m.text)}</div>` : `<div class="msgrow"><span class="avatar" aria-hidden="true">${esc(s.name[0])}</span><div class="col g4"><div class="bubble them"><strong>${esc(s.name)}:</strong> ${esc(m.text)}</div>${fbBlock(m.fb)}</div></div>`).join('');
    if (pr.compare && pr.cmp) {
      convo += `<div class="grid2">${pr.cmp.res.map((x, i) => `<div class="card"><div class="small muted">${esc(i ? 'B' : 'A')} · ${esc(t(x.ps.variant))} · ${esc(t('fictionalOutcome'))}</div><div class="bubbles mt8"><div class="bubble me usertext">${esc(pr.cmp.text)}</div><div class="bubble them"><strong>${esc(s.name)}:</strong> ${esc(x.r.reply)}</div>${pr.fb ? x.r.fb.map(f => `<div class="fb ${f.k === 'tip' ? 'tip' : ''}">${esc(f.t)}</div>`).join('') : ''}</div><button class="btn small mt8" data-action="p-continue" data-i="${i}">${esc(i ? t('pContinueB') : t('pContinueA'))}</button></div>`).join('')}</div><div class="fb tip">${esc(FB[state.lang].compare)}</div>`;
    } else if (pr.compare && !pr.cmp && pr.active) convo += `<div class="bubble sys">${esc(t('pCompareHint'))}</div>`;
    const sitLabel = pr.compare ? (pr.cmpVariants || []).map(v => t(v)).join(' / ') : t(pr.ps.variant);
    session = `<div class="chat-card">
      <div class="chat-head"><span class="avatar big" aria-hidden="true">${esc(s.name[0])}</span><div class="grow"><strong>${esc(s.name)}</strong> <span class="small muted">· ${esc(t('fictionalChar'))}</span><div class="small muted">${SICON[pr.setting]} ${esc(t('set_' + pr.setting))} · ${esc(t('pSituation'))}: ${esc(sitLabel)}</div></div>
        <label class="row small chk"><input type="checkbox" data-action="p-fb" ${pr.fb ? 'checked' : ''}> ${esc(t('pFeedback'))}</label></div>
      <div class="steps" aria-label="${esc(t('pTried'))}">${STEP_KEYS.map(([k, g]) => `<span class="step ${steps[k] ? 'done' : ''}"><span aria-hidden="true">${steps[k] ? '✓' : '○'}</span> ${esc(t(g))}</span>`).join('')}</div>
      <div class="bubbles chat-body" aria-live="polite">${convo}</div>
      ${pr.active ? (pr.paused ? `<div class="paused" role="status"><strong>${esc(t('pPaused'))}</strong><div class="row mt8"><button class="btn primary" data-action="p-resume">${esc(t('pResume'))}</button><button class="btn" data-action="p-exit">${esc(t('pExitNoSave'))}</button></div></div>`
        : `<div class="chat-compose"><textarea data-draft="ptext" data-fk="ptext" placeholder="${esc(t('pYou'))}" aria-label="${esc(t('pYou'))}">${esc(state.drafts.ptext || '')}</textarea>
      <div class="row"><button class="btn primary" data-action="p-say" ${pr.compare && pr.cmp ? 'disabled' : ''}>${esc(t('pSend'))} ➤</button><button class="btn" data-action="p-hint">💡 ${esc(t('pHint'))}</button><span class="spacer"></span><button class="btn ghost" data-action="p-pause">⏸ ${esc(t('pPause'))}</button><button class="btn ghost" data-action="p-end">${esc(t('pEnd'))}</button></div></div>`) : ''}
      ${pr.ended ? reflectHTML() : ''}</div>`;
  }
  const setup = !pr.active && !pr.ended ? `<h2 class="h3">1 · ${esc(t('pSetting'))}</h2><div class="setting-grid">${Object.keys(SETTINGS).map(k => `<button class="choice" data-action="p-setting" data-v="${k}" aria-pressed="${pr.setting === k}"><span class="sicon" aria-hidden="true">${SICON[k]}</span><strong>${esc(t('set_' + k))}</strong><span class="small muted">${esc(tx(SETTINGS[k].detail))}</span></button>`).join('')}</div>
    <h2 class="h3">2 · ${esc(t('pGoal'))}</h2><div class="row goals" role="radiogroup" aria-label="${esc(t('pGoal'))}">${goals.map(g => `<label class="goal ${pr.goal === g ? 'on' : ''}"><input type="radio" name="pgoal" data-action="p-goal" value="${g}" ${pr.goal === g ? 'checked' : ''}> ${esc(t(g))}</label>`).join('')}</div>
    <input type="text" data-draft="pgoal" data-fk="pgoal" value="${esc(state.drafts.pgoal || '')}" placeholder="${esc(t('pGoalCustom'))}" aria-label="${esc(t('pGoalCustom'))}">
    <h2 class="h3">3 · ${esc(t('pSituation'))}</h2>
    <label class="row small chk"><input type="checkbox" data-action="p-compare" ${pr.compare ? 'checked' : ''}> ${esc(t('pCompare'))}</label>
    ${pr.compare ? `<div class="grid2"><label><span class="lbl">A · ${esc(t('pSituation'))}</span><select data-action="p-sitA">${sits.map(s => `<option value="${s}" ${pr.sitA === s ? 'selected' : ''}>${esc(t(s))}</option>`).join('')}</select></label><label><span class="lbl">B · ${esc(t('pSituation'))}</span><select data-action="p-sitB">${sits.map(s => `<option value="${s}" ${pr.sitB === s ? 'selected' : ''}>${esc(t(s))}</option>`).join('')}</select></label></div>`
      : `<label><span class="lbl">${esc(t('pSituation'))}</span><select data-action="p-sit">${sits.map(s => `<option value="${s}" ${pr.situation === s ? 'selected' : ''}>${esc(t(s))}</option>`).join('')}</select></label>`}
    <div class="row"><button class="btn primary big" data-action="p-start">▶ ${esc(t('pStart'))}</button><span class="small muted">🔒 ${esc(t('privacyNote'))}</span></div>` : '';
  const side = state.layout === 'phone' ? '' : `<aside class="panel practice-side" aria-label="${esc(t('pJournal'))}"><div class="phead"><h2>${esc(t('pJournal'))}</h2></div><div class="pbody">${journalHTML()}</div></aside>`;
  return `<div class="practice-wrap"><section class="panel"><div class="phead"><h2><span aria-hidden="true">◌</span> ${esc(t('practiceTitle'))}</h2></div><div class="pbody col">
    <p class="prose small muted">${esc(t('practiceIntro'))}</p>${setup}${session}</div></section>${side}</div>`;
}
