/* ---------- Concept Lab: sensitivity, path dependence, hindsight ---------- */
const PATH_TREE = {
  q: L('Bir vadiye ilk yerleşim kuruluyor. İlk yol nereden açılsın?', 'A first settlement is founded in a valley. Where should the first road go?'),
  opts: [
    { id: 'A', n: L('Tepe yolu', 'Hill road'), next: ['m1', 'm2'] }, { id: 'B', n: L('Nehir yolu', 'River road'), next: ['m2', 'm3'] }, { id: 'C', n: L('Orman yolu', 'Forest road'), next: ['m1', 'm4'] }],
  l2q: L('Pazar nereye kurulsun?', 'Where should the market go?'),
  l2: { m1: L('Kalenin önü', 'In front of the fort'), m2: L('Köprü başı', 'At the bridgehead'), m3: L('İskele', 'At the quay'), m4: L('Kereste ambarı', 'By the timber yard') },
  l3q: L('Yüz yıl sonra kent merkezi nerede?', 'A century later, where is the city centre?'),
  l3: { m1: [L('Surlu eski kent', 'Walled old town'), L('Tepe kilisesi meydanı', 'Hilltop church square')], m2: [L('Köprü çarşısı', 'Bridge bazaar'), L('İki yaka kenti', 'Two-bank city')], m3: [L('Liman kenti', 'Port city'), L('Balıkçı mahallesi', 'Fishing quarter')], m4: [L('Bıçkıhane kasabası', 'Sawmill town'), L('Demiryolu durağı', 'Railway stop')] }
};
const LAB_CASE = { sens: 'lorenz-chaos', path: 'winchester', hind: 'arab-spring-2010' };
const MAX_STEPS = 60, LOG_FLOOR = -16;
function resetSens(keep) {
  const o = keep || { r: 3.9, x0: 0.2, x0b: 0.200001 };
  const s = { r: o.r, x0: o.x0, x0b: o.x0b }; s.a = [s.x0]; s.b = [s.x0b]; state.concept.sens = s; return s;
}
function stepSens() { const s = state.concept.sens || resetSens(); if (s.a.length > MAX_STEPS) return false; const a = s.a[s.a.length - 1], b = s.b[s.b.length - 1]; s.a.push(s.r * a * (1 - a)); s.b.push(s.r * b * (1 - b)); return true; }
let sensTimer = null;
function stopSens() { if (sensTimer) { clearInterval(sensTimer); sensTimer = null; } state.concept.sensRun = false; }
function toggleSensRun() { if (state.concept.sensRun) { stopSens(); render(); return; } state.concept.sensRun = true; sensTimer = setInterval(() => { if (!stepSens()) stopSens(); render(); }, state.motion === 'reduced' ? 250 : 140); render(); }
const fmt6 = x => (Math.round(x * 1e6) / 1e6).toFixed(6);
function labFrame(key, intro, worked, body, assumptions) {
  const c = byId(LAB_CASE[key]);
  return `<div class="col">
    <div class="lab-intro"><div class="prose">${esc(intro)}</div><details class="small"><summary>${esc(t('labWorked'))}</summary><p class="prose">${esc(worked)}</p></details></div>
    ${body}
    <div class="assume-box"><h4>${esc(t('labAssumptions'))}</h4><p class="small prose">${esc(assumptions)}</p></div>
    ${c ? `<div class="row"><button class="btn small" data-action="open-case" data-id="${c.id}">↩ ${esc(t('backToCase'))}: ${esc(tx(c.title))}</button></div>` : ''}</div>`;
}
function sensHTML() {
  const tr = TR(); const s = state.concept.sens || resetSens(); const n = s.a.length - 1;
  const W = 760, H = 230, X0 = 56, X1 = 740, Y0 = 26, Y1 = 206;
  const px = i => X0 + i / MAX_STEPS * (X1 - X0), py = x => Y1 - x * (Y1 - Y0);
  const path = arr => arr.map((x, i) => (i ? 'L' : 'M') + px(i).toFixed(1) + ',' + py(x).toFixed(1)).join(' ');
  const diff = s.a.map((x, i) => Math.abs(x - s.b[i]));
  const dpy = d => d === 0 ? Y1 : Y1 - (clamp(Math.log10(d), LOG_FLOOR, 0) - LOG_FLOOR) / (-LOG_FLOOR) * (Y1 - Y0);
  const dpath = diff.map((d, i) => (i ? 'L' : 'M') + px(i).toFixed(1) + ',' + dpy(d).toFixed(1)).join(' ');
  const zeros = diff.map((d, i) => d === 0 ? i : -1).filter(i => i >= 0);
  const yt = [1, 0.5, 0].map(v => `<line x1="${X0}" x2="${X1}" y1="${py(v)}" y2="${py(v)}" stroke="var(--sep)" stroke-dasharray="2 4"/>${svgText(X0 - 8, py(v) + 4, String(v).replace('.', tr ? ',' : '.'), { anchor: 'end', size: 11, fill: 'var(--text3)' })}`).join('');
  const lt = [0, -4, -8, -12, -16].map(e => `<line x1="${X0}" x2="${X1}" y1="${dpy(10 ** e)}" y2="${dpy(10 ** e)}" stroke="var(--sep)" stroke-dasharray="2 4"/>${svgText(X0 - 8, dpy(10 ** e) + 4, e === 0 ? '1' : `1e${e}`, { anchor: 'end', size: 11, fill: 'var(--text3)' })}`).join('');
  const xt = [0, 10, 20, 30, 40, 50, 60].map(i => svgText(px(i), Y1 + 18, String(i), { anchor: 'middle', size: 11, fill: 'var(--text3)' })).join('');
  const table = state.concept.table ? `<div class="tblwrap"><table class="tbl small"><caption class="sr-only">${esc(t('labValues'))}</caption><thead><tr><th scope="col">n</th><th scope="col" class="num">A</th><th scope="col" class="num">B</th><th scope="col" class="num">|A−B|</th></tr></thead><tbody>${s.a.map((x, i) => `<tr><td>${i}</td><td class="num">${fmt6(x)}</td><td class="num">${fmt6(s.b[i])}</td><td class="num">${diff[i] === 0 ? '0' : diff[i].toExponential(2)}</td></tr>`).join('')}</tbody></table></div>` : '';
  const body = `<div class="formula inset"><span class="lbl">${esc(t('labRule'))}</span>
      <math display="block" aria-label="${esc(tr ? 'x n artı bir eşittir r çarpı x n çarpı bir eksi x n' : 'x sub n plus one equals r times x sub n times one minus x sub n')}"><semantics><mrow><msub><mi>x</mi><mrow><mi>n</mi><mo>+</mo><mn>1</mn></mrow></msub><mo>=</mo><mi>r</mi><mo>&#x2062;</mo><msub><mi>x</mi><mi>n</mi></msub><mo>&#x2062;</mo><mo stretchy="false">(</mo><mn>1</mn><mo>&#x2212;</mo><msub><mi>x</mi><mi>n</mi></msub><mo stretchy="false">)</mo></mrow><annotation encoding="application/x-tex">x_{n+1} = r\\,x_n\\,(1-x_n)</annotation></semantics></math>
      <div class="small muted">r = ${s.r} · A: x₀ = ${s.x0} · B: x₀ = ${s.x0b} · ${esc(t('labStepN', n, MAX_STEPS))}</div></div>
    <div class="grid3"><div><label class="lbl" for="sr">r = ${s.r}</label><input type="range" id="sr" min="2.5" max="4" step="0.01" value="${s.r}" data-action="sens-r" data-fk="sr"></div>
      <div><label class="lbl" for="sxa">${esc(t('labStartA'))}</label><input type="number" id="sxa" step="any" min="0" max="1" value="${s.x0}" data-action="sens-x0" data-fk="sxa"></div>
      <div><label class="lbl" for="sxb">${esc(t('labStartB'))}</label><input type="number" id="sxb" step="any" min="0" max="1" value="${s.x0b}" data-action="sens-x0b" data-fk="sxb"></div></div>
    <div class="row"><button class="btn small" data-action="sens-step" ${n >= MAX_STEPS ? 'disabled' : ''}>${esc(t('step'))} +1</button><button class="btn small primary" data-action="sens-run" ${n >= MAX_STEPS ? 'disabled' : ''}>${esc(state.concept.sensRun ? t('pause') : t('run'))}</button><button class="btn small" data-action="sens-reset">${esc(t('reset'))}</button>
      <button class="btn small" data-action="sens-table" aria-pressed="${!!state.concept.table}">${esc(t('labTable'))}</button></div>
    <div class="result" role="status"><span class="tag illus">${esc(t('illustration'))}</span> n = ${n} · A = ${fmt6(s.a[n])} · B = ${fmt6(s.b[n])} · |A−B| = ${diff[n] === 0 ? '0' : diff[n].toExponential(2)}</div>
    <figure class="chart-box"><svg viewBox="0 0 ${W} ${H + 12}" role="img" aria-label="${esc(t('labPlotAria', n))}">${yt}${xt}<path d="${path(s.a)}" fill="none" stroke="var(--accent)" stroke-width="2"/><path d="${path(s.b)}" fill="none" stroke="var(--hyp)" stroke-width="1.6" stroke-dasharray="5 3"/>${s.a.map((x, i) => `<circle cx="${px(i).toFixed(1)}" cy="${py(x).toFixed(1)}" r="2.6" fill="var(--accent)"/>`).join('')}
      <circle cx="${X0 + 6}" cy="12" r="4" fill="var(--accent)"/>${svgText(X0 + 14, 16, 'A', { size: 12 })}<line x1="${X0 + 40}" x2="${X0 + 60}" y1="12" y2="12" stroke="var(--hyp)" stroke-width="2" stroke-dasharray="5 3"/>${svgText(X0 + 66, 16, 'B', { size: 12 })}</svg><figcaption class="small muted">${esc(t('labPlotCap'))}</figcaption></figure>
    <figure class="chart-box"><svg viewBox="0 0 ${W} ${H + 12}" role="img" aria-label="${esc(t('labDiffAria'))}">${lt}${xt}<path d="${dpath}" fill="none" stroke="var(--warn)" stroke-width="2"/>${zeros.map(i => `<rect x="${px(i) - 3}" y="${Y1 - 3}" width="6" height="6" fill="var(--warn)"/>`).join('')}</svg>
      <figcaption class="small muted">${esc(t('labDiffCap', LOG_FLOOR))}${zeros.length ? ' ' + esc(t('labZeroNote', zeros.length)) : ''}</figcaption></figure>${table}`;
  return labFrame('sens', t('labSensIntro'), t('labSensWorked'), body, t('labSensAssume'));
}
function pathHTML() {
  const tr = TR(); const picks = state.concept.path; const T = PATH_TREE;
  const p1 = picks[0], p2 = picks[1], p3 = picks[2];
  const o1 = T.opts.find(o => o.id === p1);
  const avail2 = o1 ? o1.next : []; const allM = Object.keys(T.l2);
  const stopped = state.concept.pathStopped;
  const levels = [
    { q: tx(T.q), opts: T.opts.map(o => ({ v: o.id, n: tx(o.n), ok: true })) },
    { q: tx(T.l2q), opts: allM.map(m => ({ v: m, n: tx(T.l2[m]), ok: !p1 || avail2.includes(m), why: p1 && !avail2.includes(m) ? t('pathClosedBy', tx(o1.n)) : '' })) },
    { q: tx(T.l3q), opts: p2 ? T.l3[p2].map((e, k) => ({ v: String(k), n: tx(e), ok: true })) : [] }
  ];
  const lvl = picks.length;
  let svg = '';
  T.opts.forEach((o, i) => { const x = 130 + i * 250, y = 30; const on = p1 === o.id, closed = p1 && !on; svg += `<g opacity="${closed ? 0.35 : 1}"><rect x="${x - 72}" y="${y}" width="144" height="32" rx="8" fill="${on ? 'var(--accent)' : 'var(--raised)'}" stroke="${on ? 'var(--accent)' : 'var(--outline)'}" stroke-width="${on ? 2 : 1}"/>${svgText(x, y + 21, tx(o.n), { anchor: 'middle', size: 12.5, fill: on ? 'var(--on-accent)' : 'var(--text)', weight: on ? 700 : 400 })}</g>`; o.next.forEach(m => { const j = allM.indexOf(m); const x2 = 95 + j * 190; svg += `<line x1="${x}" y1="${y + 32}" x2="${x2}" y2="130" stroke="${on ? 'var(--accent)' : 'var(--outline)'}" stroke-width="${on ? 2.5 : 1}" opacity="${closed ? 0.3 : 1}"/>`; }); });
  allM.forEach((m, j) => { const x = 95 + j * 190, y = 130; const open = !p1 || avail2.includes(m); const on = p2 === m; svg += `<g opacity="${open ? 1 : 0.3}"><rect x="${x - 76}" y="${y}" width="152" height="32" rx="8" fill="${on ? 'var(--accent)' : 'var(--raised)'}" stroke="${on ? 'var(--accent)' : 'var(--outline)'}" stroke-width="${on ? 2 : 1}"/>${svgText(x, y + 21, tx(T.l2[m]), { anchor: 'middle', size: 12.5, fill: on ? 'var(--on-accent)' : 'var(--text)', weight: on ? 700 : 400 })}${!open ? svgText(x, y + 48, tr ? 'kapandı' : 'closed', { anchor: 'middle', size: 11, fill: 'var(--text3)' }) : ''}</g>`; T.l3[m].forEach((e, k) => { const x3 = x - 46 + k * 92; const on3 = on && p3 === String(k); svg += `<line x1="${x}" y1="${y + 32}" x2="${x3}" y2="232" stroke="${on ? 'var(--accent)' : 'var(--outline)'}" opacity="${open ? (on || !p2 ? 1 : 0.3) : 0.2}"/><g opacity="${open && (on || !p2) ? 1 : 0.25}"><rect x="${x3 - 44}" y="232" width="88" height="42" rx="8" fill="${on3 ? 'var(--accent)' : 'var(--scene)'}" stroke="var(--outline)"/>${wrapLines(tx(e), 14).slice(0, 2).map((l, q) => svgText(x3, 249 + q * 14, l, { anchor: 'middle', size: 10.5, fill: on3 ? 'var(--on-accent)' : 'var(--text)' })).join('')}</g>`; }); });
  const curQ = lvl < 3 ? levels[lvl] : null;
  const choice = curQ ? `<fieldset class="choices"><legend><strong>${esc(curQ.q)}</strong></legend>${curQ.opts.map(o => `<button class="btn" data-action="path-pick" data-lvl="${lvl}" data-v="${esc(o.v)}" ${stopped || !o.ok ? 'disabled aria-disabled="true"' : ''}>${esc(o.n)}</button>${!o.ok ? `<span class="small muted why">${esc(o.why)}</span>` : ''}`).join('')}</fieldset>`
    : `<div class="result" role="status"><strong>${esc(t('labResult'))}:</strong> ${esc(tx(o1.n))} → ${esc(tx(T.l2[p2]))} → ${esc(tx(T.l3[p2][+p3]))}. ${esc(t('pathClosedCount', 12 - 4, 12))}</div>`;
  const hist = picks.length ? `<ol class="crumbs" aria-label="${esc(t('pathHistory'))}">${picks.map((v, i) => `<li>${esc(i === 0 ? tx(T.opts.find(o => o.id === v).n) : i === 1 ? tx(T.l2[v]) : tx(T.l3[p2][+v]))}</li>`).join('')}</ol>` : `<p class="small muted">${esc(t('pathNoChoice'))}</p>`;
  const list = state.concept.pathList ? `<div class="tblwrap"><table class="tbl small"><caption class="sr-only">${esc(t('pathListCap'))}</caption><thead><tr><th scope="col">${esc(t('pathFirst'))}</th><th scope="col">${esc(t('pathSecond'))}</th><th scope="col">${esc(t('pathThird'))}</th></tr></thead><tbody>${T.opts.flatMap(o => o.next.map(m => `<tr class="${p1 && p1 !== o.id ? 'closed' : ''}"><td>${esc(tx(o.n))}</td><td>${esc(tx(T.l2[m]))}</td><td>${T.l3[m].map(tx).map(esc).join(' / ')}</td></tr>`)).join('')}</tbody></table></div>` : '';
  const body = `<div class="row"><button class="btn small" data-action="path-back" ${picks.length ? '' : 'disabled'}>↶ ${esc(t('pathBack'))}</button><button class="btn small" data-action="path-reset">${esc(t('reset'))}</button><button class="btn small" data-action="path-list" aria-pressed="${!!state.concept.pathList}">${esc(t('pathListView'))}</button></div>
    ${hist}${choice}
    <figure class="chart-box tree"><svg viewBox="0 0 760 290" role="img" aria-label="${esc(t('pathAria', picks.length))}">${svg}</svg></figure>${list}`;
  return labFrame('path', t('labPathIntro'), t('labPathWorked'), body, t('labPathAssume'));
}
function hindHTML() {
  const h = state.concept.hind; const tr = TR();
  const clues = tr ? ['Bir risk haritası bölgedeki bazı ülkeleri "istikrarlı" diye yeşile boyuyor (2010).', 'Siyaset biliminde yaygın kuram: diktatörlükler baskıcıdır ama istikrar üretir.', 'Bazı liderler on yıllardır iktidarda.', 'Aralık 2010: Tunus\'ta bir seyyar satıcı kendini ateşe veriyor.'] : ['A risk map shades some countries in the region green as "stable" (2010).', 'A common theory in political science: dictatorships are repressive but produce stability.', 'Some leaders have been in power for decades.', 'December 2010: a street vendor in Tunisia sets himself on fire.'];
  const outcome = tr ? 'Sonuç (kitaba göre): Protestolar yayılır; aylar içinde Ben Ali sürgüne gider, Mübarek tutuklanır, Kaddafi öldürülür. "Otoriter dayanıklılık" kuramı çöker. Klaas\'ın sorusu açık kalır: kuram mı yanlıştı, dünya mı değişti?' : 'Outcome (per the book): protests spread; within months Ben Ali flees, Mubarak is arrested, Gaddafi is killed. The "authoritarian durability" theory collapses. Klaas\'s question stays open: was the theory wrong, or did the world change?';
  const steps = [t('hindS1'), t('hindS2'), t('hindS3')];
  const stepper = `<ol class="stepper">${steps.map((s, i) => `<li class="${h.stage === i ? 'on' : h.stage > i ? 'done' : ''}" ${h.stage === i ? 'aria-current="step"' : ''}>${esc(s)}</li>`).join('')}</ol>`;
  let body = stepper;
  if (h.stage === 0) body += `<div class="card"><h4>${esc(t('hindAvail'))}</h4><ol class="prose">${clues.map(x => `<li>${esc(x)}</li>`).join('')}</ol><button class="btn small primary" data-action="hind-next">${esc(t('hindToPredict'))}</button></div>`;
  else if (h.stage === 1) body += `<details class="small"><summary>${esc(t('hindAvail'))}</summary><ol>${clues.map(x => `<li>${esc(x)}</li>`).join('')}</ol></details>
      <label class="lbl" for="h1">${esc(t('hindG1'))}</label><textarea id="h1" data-draft="h1" data-fk="h1">${esc(state.drafts.h1 || '')}</textarea>
      <label class="lbl" for="h2">${esc(t('hindG2'))}</label><textarea id="h2" data-draft="h2" data-fk="h2">${esc(state.drafts.h2 || '')}</textarea>
      <div class="row"><button class="btn small primary" data-action="hind-reveal">${esc(t('hindLock'))}</button></div>`;
  else body += `<div class="grid2"><div class="card"><h4>${esc(t('hindYours'))}</h4><ol class="usertext"><li>${esc(h.g1 || '—')}</li><li>${esc(h.g2 || '—')}</li></ol><p class="small muted">${esc(t('hindAvailThen'))}</p></div><div class="card"><h4>${esc(t('hindHappened'))}</h4><p class="prose">${esc(outcome)}</p><p class="small muted">${esc(t('pdfP'))} 185–186 · ${esc(t('hindLater'))}</p></div></div>
      <label class="lbl" for="h3"><strong>${esc(t('hindQ3'))}</strong></label><textarea id="h3" data-draft="h3" data-fk="h3">${esc(state.drafts.h3 || '')}</textarea>`;
  body += `<div class="row"><button class="btn small" data-action="hind-reset">${esc(t('reset'))}</button></div>`;
  return labFrame('hind', t('labHindIntro'), t('labHindWorked'), body, t('labHindAssume'));
}
function conceptsHTML() {
  const tabs = ['sens', 'path', 'hind'];
  const tab = state.concept.tab;
  const body = tab === 'sens' ? sensHTML() : tab === 'path' ? pathHTML() : hindHTML();
  return `<div class="reading wide col"><section class="panel"><div class="phead"><h2>${esc(t('conceptsTitle'))}</h2></div>
    <div class="tabs sticky-tabs" role="tablist" aria-label="${esc(t('conceptsTitle'))}">${tabs.map(k => `<button class="tab" role="tab" id="ctab-${k}" aria-controls="cpanel" aria-selected="${tab === k}" data-action="concept-tab" data-v="${k}">${esc(t('c_' + k))}</button>`).join('')}</div>
    <div class="pbody" role="tabpanel" id="cpanel" aria-labelledby="ctab-${tab}">${body}</div></section></div>`;
}
