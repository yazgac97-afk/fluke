/* ---------- Claude provider: the user's own Anthropic API key, called directly from the app ----------
   The key is stored only on this device (its own store record "ai"); it never enters exports, transfers, notes or logs.
   Context sent = the chips the user left in context (case, scene, claim, link, scenario, lab, chosen notes, practice),
   the whole current case as structured data, the case catalog and the running conversation. */
const AI_MODELS = [['claude-sonnet-5-5', 'Claude Sonnet 5.5'], ['claude-opus-5-5', 'Claude Opus 5.5'], ['claude-haiku-5-5', 'Claude Haiku 5.5']];
const AI_TAGS = { olay: 'event', event: 'event', klaas: 'klaas', 'varsayım': 'assume', varsayim: 'assume', assume: 'assume', assumption: 'assume', 'çelişki': 'conflict', celiski: 'conflict', conflict: 'conflict' };
const aiCfg = () => (state.ai ||= Object.assign({ key: '', model: 'claude-sonnet-5-5' }, Store.get('ai', {}) || {}));
const claudeReady = () => /^sk-ant-/.test(aiCfg().key || '');
function aiKeyClean(raw) {
  const s = String(raw || '').normalize('NFKC').replace(/[\u200B-\u200D\u2060\uFEFF\u00A0\s]/g, '').replace(/[‐‑‒–—―−]/g, '-');
  const m = s.match(/sk-ant-[A-Za-z0-9_-]+/); return m ? m[0] : s.replace(/^["'`]+|["'`]+$/g, '');
}
function aiErr(status, msg, type) {
  const m = String(msg || ''); const tr = TR();
  if (status === 401 || /invalid x-api-key|authentication/i.test(m)) return tr ? 'Anthropic bu anahtarı tanımadı. Ayarlar → Atlas Asistanı bölümünden console.anthropic.com → API Keys\'te oluşturduğun anahtarın tamamını yapıştır.' : 'Anthropic did not recognise this key. Paste the full key from console.anthropic.com → API Keys in Settings → Atlas Assistant.';
  if (/credit balance|billing|purchase credits/i.test(m)) return tr ? 'Anthropic hesabında kredi yok. console.anthropic.com → Billing\'den kredi yükleyince çalışır.' : 'Your Anthropic account has no credit. Add credit at console.anthropic.com → Billing.';
  if (status === 403 || type === 'permission_error') return (tr ? 'Anahtarın bu işlem için izni yok: ' : 'The key lacks permission: ') + m;
  if (status === 404 || type === 'not_found_error') return (tr ? 'Seçili model bu anahtarla kullanılamıyor; Ayarlar\'dan başka bir model seç. ' : 'The selected model is not available for this key; pick another in Settings. ') + m;
  if (status === 429 || type === 'rate_limit_error') return tr ? 'Kullanım sınırına takıldın; biraz bekleyip yeniden dene.' : 'Rate limit reached; wait a moment and retry.';
  if (status === 529 || type === 'overloaded_error') return tr ? 'Anthropic şu an yoğun; birkaç saniye sonra yeniden dene.' : 'Anthropic is overloaded; retry in a few seconds.';
  return m || ('HTTP ' + status);
}

/* the current case as compact structured data, in the UI language */
function caseDigest(c) {
  if (!c) return null;
  const node = id => { const n = c.causes && c.causes.nodes.find(x => x.id === id); return n ? tx(n.n) : id; };
  return {
    id: c.id, title: tx(c.title), chapter: c.ch, type: c.type, date: tx(c.date), place: tx(c.place), people: c.people || [], summary: tx(c.summary),
    bookPdfPages: pagesStr(c.pdf), sourceStatus: c.status,
    scenes: (c.scenes || []).map((s, i) => ({ n: i + 1, date: tx(s.date), place: tx(s.place), actors: s.actors || [], observed: tx(s.observed), knownThen: tx(s.then), knownNow: tx(s.now),
      claims: (s.claims || []).map(cl => ({ label: cl.tag, text: tx(cl.t), sources: (cl.s || []).map(id => SOURCES[id] ? SOURCES[id].title + ' [' + SOURCES[id].status + ']' : id) })) })),
    causalLinks: c.causes ? c.causes.edges.map(e => ({ from: node(e.a), to: node(e.b), label: e.tag, basis: tx(e.why) })) : [],
    turningPoints: (c.branchPoints || []).map(bp => ({ question: tx(bp.q), changedCondition: tx(bp.change), branches: bp.branches.map(b => ({ id: b.id, title: tx(b.title), extraAssumption: tx(b.extra), whyUncertain: tx(b.why) })) }))
  };
}
let _aiCatalog = { lang: null, text: '' };
function aiCatalog() {
  if (_aiCatalog.lang === state.lang) return _aiCatalog.text;
  const lines = CASES.map(c => `${c.id} | ${t('chShort')} ${c.ch} | ${tx(c.title)} | ${tx(c.date)} | ${trunc(tx(c.summary).replace(/\s+/g, ' '), 220)}`);
  _aiCatalog = { lang: state.lang, text: lines.join('\n') }; return _aiCatalog.text;
}
function aiSystem() {
  const tr = TR();
  const rules = tr ? [
    'Sen Fluke Atlas\'ın asistanısın. Fluke Atlas, Brian Klaas\'ın "Fluke: Chance, Chaos, and Why Everything We Do Matters" (Scribner, 2024) kitabından yapılmış bir çalışma uygulaması: tarihsel vakalar, sahneler, kaynaklı iddialar, nedensel bağlantılar, varsayımsal dallar, kavram deneyleri (kaos/kelebek etkisi, yol bağımlılığı, geriye dönük yanılgı) ve bir tanışma pratiği bölümü.',
    'Türkçe, doğal ve akıcı yaz; kullanıcıyla sohbet eder gibi, net ve öğretici ol. Soruyu doğrudan yanıtla, gerekirse açıkla, örnek ver, takip sorusu öner. Kısa sorulara kısa yanıt ver.',
    'Uygulamanın verisi (aşağıdaki katalog ve kullanıcının mesajındaki bağlam) önceliklidir. Kitap ve tarih hakkındaki genel bilgini de kullanabilirsin, ama uygulamada olmayan bilgiyi "genel bilgi" olarak belirt.',
    'Kanıt türlerini ayır: bir satır kaynakta belirtilen olaysa başına [olay], Klaas\'ın yorumuysa [Klaas], varsayım/hipotezse [varsayım], kaynaklar çelişiyorsa [çelişki] yaz. Bu etiketleri yalnızca gerçekten işe yaradığı satırlarda kullan.',
    'Kaynak, sayfa, tarih, sayı ya da alıntı uydurma; bilmediğin şeyi "bilmiyorum" diye söyle. Kişilerin özel niyetlerini kesin bilgi gibi sunma. Varsayımsal dallar varsayımdır.',
    'Biçim: kısa paragraflar, gerektiğinde "- " madde işaretleri ve **kalın**. Başlık, tablo ya da kod bloğu kullanma.',
    'Tanışma pratiği bölümündeki sorularda saygılı, rıza ve sınırlara dikkat eden somut öneriler ver; karşı tarafın "hayır"ını ya da gitme isteğini her zaman kabul et.'
  ] : [
    'You are the Fluke Atlas assistant. Fluke Atlas is a study app built from Brian Klaas\'s "Fluke: Chance, Chaos, and Why Everything We Do Matters" (Scribner, 2024): historical cases, scenes, sourced claims, causal links, hypothetical branches, concept labs (chaos/butterfly effect, path dependence, hindsight bias) and a meeting-practice section.',
    'Write in natural, fluent English; be conversational, clear and instructive. Answer the question directly, explain when useful, give examples, suggest a follow-up. Keep short questions short.',
    'The app\'s data (the catalog below and the context in the user\'s message) comes first. You may also use your general knowledge of the book and of history, but flag anything not in the app as "general knowledge".',
    'Keep evidence types apart: start a line with [event] if a source states it, [klaas] for Klaas\'s interpretation, [assume] for a hypothesis, [conflict] when sources disagree. Use these labels only where they help.',
    'Never invent sources, pages, dates, numbers or quotes; say "I don\'t know" when you don\'t. Do not present people\'s private motives as fact. Hypothetical branches stay hypothetical.',
    'Format: short paragraphs, "- " bullets when helpful, **bold**. No headings, tables or code blocks.',
    'For meeting-practice questions give respectful, concrete advice that minds consent and boundaries; always accept the other person\'s "no" or wish to leave.'
  ];
  return [{ type: 'text', text: rules.join('\n') + '\n\n' + (tr ? 'Uygulamadaki tüm vakalar (kimlik | bölüm | başlık | tarih | özet):' : 'All cases in the app (id | chapter | title | date | summary):') + '\n' + aiCatalog(), cache_control: { type: 'ephemeral' } }];
}
/* what goes with the newest question: the selected context plus the whole current case */
function aiContext(q) {
  const p = outboundPayload(q); const ctx = Object.assign({}, p.context);
  if (state.view === 'practice') {
    const pr = state.practice;
    if (ctx.practice) ctx.practice.transcript = pr.msgs.slice(-16).map(m => ({ who: m.who === 'me' ? 'user' : 'other person (fictional)', text: m.text }));
  } else if (ctx.case) { ctx.fullCase = caseDigest(cur()); delete ctx.case; }
  return { view: state.view, mode: p.mode, context: ctx, excluded: p.excluded };
}
function aiMessages(store, q) {
  const hist = [];
  store.msgs.forEach(m => {
    const text = m.role === 'user' ? m.text : (m.md != null ? m.md : (m.segs || []).map(s => s.text).join('\n'));
    if (!text || m.failed) return; const role = m.role === 'user' ? 'user' : 'assistant';
    if (hist.length && hist[hist.length - 1].role === role) hist[hist.length - 1].content += '\n\n' + text; else hist.push({ role, content: text });
  });
  while (hist.length && hist[0].role !== 'user') hist.shift();
  const recent = hist.slice(-20); while (recent.length && recent[0].role !== 'user') recent.shift();
  const ctxText = (TR() ? 'Uygulamadaki bağlam (JSON):\n' : 'App context (JSON):\n') + JSON.stringify(aiContext(q));
  recent.push({ role: 'user', content: [{ type: 'text', text: ctxText }, { type: 'text', text: q }] });
  return recent;
}

/* tiny safe markdown: paragraphs, "- " bullets, numbered lines, **bold**, *italic*, `code`, evidence labels */
function aiMd(src) {
  const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, '$1<em>$2</em>').replace(/`([^`]+)`/g, '<code>$1</code>');
  const label = s => { const m = s.match(/^\s*\[([^\]]{2,12})\]\s*/); const tag = m && AI_TAGS[m[1].toLocaleLowerCase('tr')]; return tag ? tagBadge(tag, true) + ' ' + inline(s.slice(m[0].length)) : inline(s); };
  const out = []; let list = null;
  const close = () => { if (list) { out.push(`</${list}>`); list = null; } };
  String(src || '').replace(/\r/g, '').split('\n').forEach(line => {
    const l = line.replace(/^#{1,6}\s+/, '');
    let m;
    if ((m = l.match(/^\s*[-•*]\s+(.*)$/))) { if (list !== 'ul') { close(); out.push('<ul>'); list = 'ul'; } out.push(`<li>${label(m[1])}</li>`); return; }
    if ((m = l.match(/^\s*(\d+)[.)]\s+(.*)$/))) { if (list !== 'ol') { close(); out.push('<ol>'); list = 'ol'; } out.push(`<li>${label(m[2])}</li>`); return; }
    close(); if (l.trim()) out.push(`<p>${label(l)}</p>`);
  });
  close(); return out.join('');
}

const ClaudeProvider = {
  ctrl: null,
  cancel() { if (this.ctrl) this.ctrl.abort('canceled'); },
  async send(store, q, msg) {
    const cfg = aiCfg(); this.ctrl = new AbortController(); const ctrl = this.ctrl;
    const body = { model: cfg.model, max_tokens: 2048, stream: true, system: aiSystem(), messages: aiMessages(store, q) };
    let res;
    try {
      res = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal: ctrl.signal, credentials: 'omit', cache: 'no-store',
        headers: { 'content-type': 'application/json', 'x-api-key': cfg.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify(body) });
    } catch (e) { this.ctrl = null; if (ctrl.signal.aborted) throw { canceled: true }; throw { text: (TR() ? 'api.anthropic.com\'a ulaşılamadı; internet bağlantını kontrol et.' : 'Could not reach api.anthropic.com; check your connection.') }; }
    if (!res.ok) { let j = null; try { j = await res.json(); } catch (e) { } this.ctrl = null; throw { text: aiErr(res.status, j && j.error && j.error.message, j && j.error && j.error.type) }; }
    const reader = res.body.getReader(); const dec = new TextDecoder(); let buf = ''; let last = 0;
    try {
      for (;;) {
        const { value, done } = await reader.read(); if (done) break;
        buf += dec.decode(value, { stream: true });
        let i; while ((i = buf.indexOf('\n\n')) >= 0) {
          const ev = buf.slice(0, i); buf = buf.slice(i + 2);
          const data = ev.split('\n').filter(l => l.startsWith('data:')).map(l => l.slice(5).trim()).join('');
          if (!data) continue; let j; try { j = JSON.parse(data); } catch (e) { continue; }
          if (j.type === 'content_block_delta' && j.delta && j.delta.type === 'text_delta') msg.md += j.delta.text;
          else if (j.type === 'message_delta' && j.delta && j.delta.stop_reason === 'max_tokens') msg.md += TR() ? '\n\n… (yanıt uzunluk sınırında kesildi; "devam et" yazabilirsin)' : '\n\n… (cut at the length limit; type "continue")';
          else if (j.type === 'error') throw { text: aiErr(0, j.error && j.error.message, j.error && j.error.type) };
        }
        const now = Date.now(); if (now - last > 60) { last = now; aiPaint(msg); }
      }
    } catch (e) { if (ctrl.signal.aborted) throw { canceled: true }; throw e.text ? e : { text: String(e.message || e) }; }
    finally { this.ctrl = null; }
  }
};
function aiPaint(msg) {
  const el = document.querySelector(`.msgs [data-mid="${msg.id}"] .ai-body`);
  if (el) { el.innerHTML = aiMd(msg.md) || '<span class="spin" aria-hidden="true"></span>'; const box = el.closest('.msgs'); if (box && box.scrollHeight - box.scrollTop - box.clientHeight < 160) box.scrollTop = box.scrollHeight; }
}
let _aiSeq = 0;
function sendClaude(q, dk) {
  const store = chatStore();
  if (store.aiBusy) return;
  if (navigator.onLine === false) { toast(t('aiOffline'), 'err'); return; }
  store.msgs.push({ role: 'user', text: q });
  const msg = { role: 'bot', ai: true, md: '', id: 'ai' + (++_aiSeq) + Date.now(), streaming: true };
  /* history for the request is taken before the empty answer bubble is added */
  const hist = { msgs: store.msgs.slice(0, -1) };
  store.msgs.push(msg); store.aiBusy = true; store.aiLastQ = q;
  delete state.drafts[dk]; saveDraftsSoon(); render(); scrollChat();
  ClaudeProvider.send(hist, q, msg).then(() => {
    msg.streaming = false; if (!msg.md.trim()) msg.md = TR() ? '(boş yanıt)' : '(empty reply)';
  }, e => {
    msg.streaming = false;
    if (e && e.canceled) { if (!msg.md) { store.msgs.pop(); store.msgs.pop(); state.drafts[dk] = q; } else msg.md += TR() ? '\n\n(durduruldu)' : '\n\n(stopped)'; }
    else { msg.failed = true; msg.err = (e && e.text) || 'error'; }
  }).finally(() => { store.aiBusy = false; render(); scrollChat(); });
}
function aiMsgHTML(m) {
  const head = `<div class="small ai-head"><span aria-hidden="true">✦</span> ${esc(t('aiLabel', (AI_MODELS.find(x => x[0] === aiCfg().model) || [0, aiCfg().model])[1]))}</div>`;
  if (m.failed) return `<div class="msg err" role="alert" data-mid="${esc(m.id)}"><strong>${esc(m.err)}</strong><div class="row mt8"><button class="btn small primary" data-action="ai-retry" data-mid="${esc(m.id)}">${esc(t('retry'))}</button><button class="btn small" data-action="settings-open" data-v="assistant">${esc(t('settings'))}</button></div></div>`;
  return `<div class="msg bot ai claude" data-mid="${esc(m.id)}">${head}<div class="ai-body">${aiMd(m.md) || '<span class="spin" aria-hidden="true"></span>'}</div>${m.streaming ? `<div class="row mt8"><button class="btn small" data-action="ai-stop">${esc(t('aiStop'))}</button></div>` : ''}</div>`;
}
function aiRetry(id) {
  const store = chatStore(); const i = store.msgs.findIndex(m => m.id === id); if (i < 1) return;
  const q = store.msgs[i - 1].role === 'user' ? store.msgs[i - 1].text : store.aiLastQ; store.msgs.splice(i - 1, 2);
  sendClaude(q, state.view === 'practice' ? 'pchat' : 'chat');
}

/* settings: key + model, tested against the API before it is stored */
function aiSettingsHTML() {
  const cfg = aiCfg(); const has = claudeReady();
  return `<div class="ai-set">
    <p class="small">${esc(t('aiExplain'))}</p>
    <label class="lbl" for="aikey">${esc(t('aiKeyLbl'))}</label>
    <div class="row"><input type="password" id="aikey" class="grow" data-fk="aikey" autocomplete="off" spellcheck="false" placeholder="sk-ant-api…" value="${esc(has ? cfg.key : '')}"><button class="btn small" data-action="ai-key-show">${esc(t('aiShow'))}</button></div>
    <label class="lbl" for="aimodel">${esc(t('aiModelLbl'))}</label>
    <select id="aimodel" data-draft="ai-model">${AI_MODELS.map(([id, n]) => `<option value="${id}" ${(state.drafts['ai-model'] ?? cfg.model) === id ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
    <div class="row mt8"><button class="btn small primary" data-action="ai-key-save">${esc(t('aiTestSave'))}</button>${has ? `<button class="btn small" data-action="ai-key-del">${esc(t('aiDel'))}</button>` : ''}<span class="small muted grow" id="ai-key-status" role="status">${esc(has ? t('aiReady') : '')}</span></div>
    <p class="small muted">${esc(t('aiKeyPrivacy'))}</p></div>`;
}
async function aiKeySave() {
  const st = m => { const e = document.getElementById('ai-key-status'); if (e) e.textContent = m; };
  const inp = document.getElementById('aikey'); const v = aiKeyClean(inp ? inp.value : '');
  const sel = document.getElementById('aimodel'); let model = sel ? sel.value : aiCfg().model;
  if (!v) { st(t('aiKeyEmpty')); return; }
  if (/^sk-ant-(oat|ort)/.test(v)) { st(t('aiKeyOauth')); return; }
  if (!/^sk-ant-/.test(v)) { st(t('aiKeyWrong')); return; }
  if (inp) inp.value = v; st(t('aiTesting'));
  let r, j = null;
  try { r = await fetch('https://api.anthropic.com/v1/models?limit=100', { headers: { 'x-api-key': v, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, credentials: 'omit', cache: 'no-store' }); try { j = await r.json(); } catch (e) { } }
  catch (e) { st(TR() ? 'api.anthropic.com\'a ulaşılamadı; internet bağlantını kontrol et.' : 'Could not reach api.anthropic.com; check your connection.'); return; }
  if (!r.ok) { st(aiErr(r.status, j && j.error && j.error.message, j && j.error && j.error.type)); return; }
  const have = new Set(((j && j.data) || []).map(m => m.id));
  if (have.size && !have.has(model)) { const alt = AI_MODELS.map(x => x[0]).find(id => have.has(id)) || [...have].find(id => /sonnet/.test(id)) || [...have][0]; if (alt) model = alt; }
  const cfg = { key: v, model };
  if (await persist('ai', cfg)) { state.ai = cfg; delete state.drafts['ai-model']; state.drafts['chat-prov'] = 'claude'; toast(t('aiSaved'), 'ok'); render(); }
}
async function aiKeyDel() { const cfg = { key: '', model: aiCfg().model }; if (await persist('ai', cfg)) { state.ai = cfg; if (state.drafts['chat-prov'] === 'claude') delete state.drafts['chat-prov']; toast(t('aiDeleted'), 'info'); render(); } }
