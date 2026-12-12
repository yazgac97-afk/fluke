/* ---------- playback: one timer at most; paused on background, window close and evidence inspection ---------- */
let timer = null, lastTick = 0;
function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }
function play() {
  const c = cur(); if (!isPlayable(c)) return;
  if (state.sceneIdx >= c.scenes.length - 1 && state.elapsed >= sceneMs()) { state.sceneIdx = 0; state.elapsed = 0; state.animate = true; }
  state.playing = true; lastTick = performance.now(); stopTimer(); timer = setInterval(tick, 100); render(); announce(t('livePlaying'));
}
function pause(silent) { const was = state.playing; state.playing = false; stopTimer(); if (!silent) { render(); if (was) announce(t('livePaused')); } }
function tick() {
  if (!state.playing) { stopTimer(); return; }
  const now = performance.now(); state.elapsed += (now - lastTick) * state.speed; lastTick = now;
  const p = Math.min(1, state.elapsed / sceneMs()); const bar = $('#prog'); if (bar) bar.style.width = (p * 100) + '%';
  if (p >= 1) { const c = cur(); if (state.sceneIdx < c.scenes.length - 1) goScene(state.sceneIdx + 1, true); else pause(); }
}
function goScene(i, fromTimer) {
  const c = cur(); if (!isPlayable(c)) return;
  const ni = clamp(i, 0, c.scenes.length - 1); const changed = ni !== state.sceneIdx;
  if (changed) { state.tickFrom = yearOf(c.scenes[state.sceneIdx].year); state.hlClaim = null; state.know = 'then'; }
  state.sceneIdx = ni; state.elapsed = 0; state.animate = changed;
  if (!fromTimer) lastTick = performance.now();
  render();
  if (changed) { const sc = curScene(); announce(`${t('sceneOf', state.sceneIdx + 1, c.scenes.length)}: ${tx(sc.date)}, ${tx(sc.place)}.`); }
}
function openCase(id, sceneIdx) {
  const c = byId(id); if (!c) return;
  pause(true);
  state.caseId = id; state.sceneIdx = isPlayable(c) ? clamp(sceneIdx || 0, 0, c.scenes.length - 1) : 0; state.elapsed = 0; state.know = 'then';
  state.edgeId = null; state.bpId = null; state.cmp = null; state.expSel = []; state.customPreview = false; state.stageTab = 'scene'; state.altPane = 'hist';
  state.view = 'atlas'; state.coverageFull = false; state.drawer = null; state.animate = true; state.hlClaim = null; state.zoom = 1; state.pan = { x: 0, y: 0 }; state.chOpen[c.ch] = true;
  render(); const cen = $('#center'); if (cen) cen.scrollTop = 0;
}
function exportExps(list, name) {
  const doc = { format: 'fluke-atlas-transfer', schemaVersion: SCHEMA_VERSION, app: 'Fluke Atlas', appVersion: APP_VERSION, platform: Platform.kind, exportedAt: new Date().toISOString(), label: 'Varsayımsal senaryo / Hypothetical scenario', disclaimer: 'Dallar varsayımsaldır; kaynaklı tarihsel olaylar yalnızca sharedHistory ve sourceRefs alanlarındadır. / Branches are hypothetical; sourced historical events appear only in sharedHistory and sourceRefs.', experiments: list };
  Platform.saveFile(name, JSON.stringify(doc, null, 2)).then(r => { if (r.ok) toast(t('exported'), 'ok'); else if (!r.canceled) toast(t('exportFail'), 'err'); });
}
