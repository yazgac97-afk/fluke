/* ---------- boot: load the durable store, restore the last view paused, then render ---------- */
async function boot() {
  await Store.init();
  const restored = Store.get('resume', null) != null;
  initState();
  document.addEventListener('click', onClick);
  document.addEventListener('input', onInput);
  document.addEventListener('change', onChange);
  document.addEventListener('toggle', onToggle, true);
  document.addEventListener('keydown', onKey);
  document.addEventListener('pointerdown', onPointerDown);
  document.addEventListener('pointermove', onPointerMove);
  document.addEventListener('pointerup', onPointerUp);
  let rq = 0, lastSig = '';
  window.addEventListener('resize', () => { cancelAnimationFrame(rq); rq = requestAnimationFrame(() => { const sig = layoutMode() + inspectorMode(); if (sig !== lastSig) { lastSig = sig; render(); } }); });
  if (window.matchMedia) {
    matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { if (state.theme === 'system' || state.theme === 'contrast') render(); });
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => { if (!state.motionExplicit) { state.motion = sysReduce() ? 'reduced' : 'normal'; render(); } });
  }
  Platform.onBack(() => handleBack());
  /* backgrounding or closing never leaves a playback timer running; drafts are flushed */
  Platform.onBackground(() => { if (state.playing) pause(true); stopSens(); flushDrafts(); Store.set('resume', resumeObj()); });
  if (NATIVE && NATIVE.onBeforeClose) NATIVE.onBeforeClose(async () => { pause(true); stopSens(); await flushDrafts(); await Store.set('resume', resumeObj()); });
  render(); lastSig = layoutMode() + inspectorMode();
  document.documentElement.classList.add('ready');
  /* a one-line self-check that the Windows and Android smoke tests read */
  const sc = curScene();
  console.log('FLUKE_SELFTEST ' + JSON.stringify({ ok: !!$('.app'), version: APP_VERSION, platform: Platform.kind, cases: CASES.length, restored, view: state.view, caseId: state.caseId, scene: sc ? sc.id : null, playing: state.playing, notes: state.notes.length, lang: state.lang, theme: state.theme }));
  window.__atlas = { state, CASES, SOURCES, coverage, render, fold, toyModel, parseImport, searchResults, Store, Platform, handleBack, goScene, outboundPayload, inventoryReasons };
}
boot();
