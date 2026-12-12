/* ---------- Meeting Practice engine (adult, everyday, respectful conversation rehearsal; fictional characters) ---------- */
const SETTINGS = {
  friends: { name: 'Ada', detail: L('Ortak arkadaşınız Deniz\'in doğum günü pikniği. Masada kimsenin tarifini bilmediği baharatlı bir salata var; ikiniz aynı anda kepçeye uzanıyorsunuz.', 'Your mutual friend Deniz\'s birthday picnic. There\'s a spiced salad nobody knows the recipe for; you both reach for the spoon at the same moment.'), topic: L('salata', 'salad') },
  book: { name: 'Elif', detail: L('Bir romanın yazarıyla yapılan panel az önce bitti. İkiniz de salondan yeni çıktınız ve çay masasının yanında, ellerinizde imzalatılacak kitaplarla duruyorsunuz.', 'A panel with a novelist has just ended. You\'ve both just come out of the hall and are standing by the tea table holding books to be signed.'), topic: L('panel', 'panel') },
  workshop: { name: 'Selin', detail: L('Seramik atölyesinde fırının boşalmasını bekliyorsunuz. Onun kâsesinin kenarında küçük bir çatlak var; seninki biraz yamuk çıkmış.', 'At a ceramics workshop you\'re both waiting for the kiln to be emptied. Her bowl has a small crack on the rim; yours came out a bit lopsided.'), topic: L('kâse', 'bowl') }
};
const P = {
  tr: {
    friends: { greet: ['Selam! Bu salatanın tarifini bilen var mı acaba?', 'Merhaba.', 'Selam, ben de tam kalkıyordum.'], open: ['İçinde nar ekşisi var gibi; ben bayıldım. Sen Deniz\'i nereden tanıyorsun?', 'Bilmem, güzelmiş.', 'Güzel soru ama şimdi gitmem gerekiyor, yarın erken kalkacağım.'], closed: ['Evet, bayağı beğendim. Sen?', 'Evet.', 'Evet. Ama ben artık çıkıyorum.'], follow: ['Aslında annemin yaptığı bir tarife benziyor; ondan aklıma takıldı. Sen yemek yapar mısın?', 'Annemin tarifine benziyor biraz.'], stmt: ['Ha, ilginç. Sen nasıl tanıştın onlarla?', 'Hı hı.'], leave: 'Gerçekten gitmem gerekiyor. İyi akşamlar.', closeOk: 'Ben de memnun oldum, iyi akşamlar!', appearance: ['Teşekkürler. Salatayı denedin mi bu arada?', 'Hmm, teşekkürler.'], late: 'Çok keyifliydi, ben bir su alacağım şimdi.' },
    book: { greet: ['Merhaba! Panel güzeldi, değil mi?', 'Merhaba.', 'Merhaba, ben de çıkıyordum.'], open: ['Yazarın karakterleri yazarken onları dinlediğini söylemesi aklımda kaldı. Seninki?', 'Son kısmı.', 'Son kısmı sevdim ama şimdi arkadaşıma yetişmem gerek.'], closed: ['Evet, okudum; ikinci yarısı daha güçlü bence. Sen okudun mu?', 'Evet.', 'Evet. Ama ben artık gitmeliyim.'], follow: ['Bence en çok da sessiz sahnelerde işe yarıyor. Sen hangi sahneyi sevdin?', 'Sessiz sahnelerde güzel.'], stmt: ['Anlıyorum. Sen bu yazarı nereden keşfettin?', 'Olabilir.'], leave: 'Gerçekten gitmem gerekiyor. İyi akşamlar.', closeOk: 'Ben de memnun oldum, iyi akşamlar!', appearance: ['Teşekkürler. Kitabı imzalatacak mısın?', 'Hmm, teşekkürler.'], late: 'Çok güzel sohbetti, ben sıraya gireyim artık.' },
    workshop: { greet: ['Selam! Fırın biraz gecikti galiba.', 'Selam.', 'Selam, ben de çıkmak üzereydim.'], open: ['Çatlak beni üzdü ama sanırım kenarı ince bıraktım. Seninki nasıl çıktı?', 'Biraz çatladı.', 'Güzel soru ama yetişmem gereken bir yer var, ben çıkıyorum.'], closed: ['Evet, ilk dönemim. Sen?', 'Evet.', 'Evet. Ama ben artık gidiyorum.'], follow: ['Kenarı biraz daha kalın bırakmayı deneyeceğim. Sen sırlamayı mı daha çok seviyorsun, çarkı mı?', 'Kenarı kalın bırakacağım.'], stmt: ['Ha, güzel. Sen ne zamandır geliyorsun?', 'Anladım.'], leave: 'Gerçekten gitmem gerekiyor. İyi akşamlar.', closeOk: 'Ben de memnun oldum, iyi akşamlar!', appearance: ['Teşekkürler. Seninki de fena görünmüyor bu arada.', 'Hmm, teşekkürler.'], late: 'Çok keyifliydi, ben kâsemi alayım artık.' }
  },
  en: {
    friends: { greet: ['Hi! Does anyone know the recipe for this salad?', 'Hi.', 'Hi, I was actually just leaving.'], open: ['There\'s pomegranate molasses in it, I think — I love it. How do you know Deniz?', 'Not sure, it\'s nice.', 'Good question, but I need to go now — early start tomorrow.'], closed: ['Yes, I really like it. You?', 'Yes.', 'Yes. But I\'m heading off now.'], follow: ['It reminds me of my mum\'s recipe, that\'s why I\'m curious. Do you cook?', 'A bit like my mum\'s recipe.'], stmt: ['Oh, interesting. How did you meet them?', 'Mm-hm.'], leave: 'I really do need to go. Have a good evening.', closeOk: 'Nice to meet you too, have a good evening!', appearance: ['Thanks. Have you tried the salad, by the way?', 'Hm, thanks.'], late: 'This was fun — I\'m going to grab some water now.' },
    book: { greet: ['Hi! The panel was good, wasn\'t it?', 'Hi.', 'Hi, I was just heading out.'], open: ['What stayed with me was the author saying she listens to her characters. And you?', 'The last part.', 'I liked the last part, but I need to catch my friend now.'], closed: ['Yes, I\'ve read it; the second half is stronger, I think. Have you?', 'Yes.', 'Yes. But I should go now.'], follow: ['I think it works best in the quiet scenes. Which scene did you like?', 'It\'s nice in the quiet scenes.'], stmt: ['I see. How did you discover this author?', 'Could be.'], leave: 'I really do need to go. Have a good evening.', closeOk: 'Nice to meet you too, have a good evening!', appearance: ['Thanks. Are you getting your book signed?', 'Hm, thanks.'], late: 'Lovely chat — I\'ll join the queue now.' },
    workshop: { greet: ['Hi! The kiln\'s running late, I think.', 'Hi.', 'Hi, I was about to leave.'], open: ['The crack bugged me, but I think I left the rim too thin. How did yours turn out?', 'It cracked a bit.', 'Good question, but I have somewhere to be — I\'m off.'], closed: ['Yes, it\'s my first term. You?', 'Yes.', 'Yes. But I\'m leaving now.'], follow: ['I\'ll try leaving the rim a bit thicker. Do you prefer glazing or the wheel?', 'I\'ll leave the rim thicker.'], stmt: ['Oh, nice. How long have you been coming?', 'I see.'], leave: 'I really do need to go. Have a good evening.', closeOk: 'Nice to meet you too, have a good evening!', appearance: ['Thanks. Yours doesn\'t look bad either.', 'Hm, thanks.'], late: 'This was fun — I\'ll go get my bowl now.' }
  }
};
/* a busy character: polite, short on time; a courteous close completes the session */
const BUSY = {
  tr: { friends: 'Selam! Mutfakta pastayı kesmeye yardım ediyorum, birazdan dönmem lazım.', book: 'Merhaba! İmza sırasındayım, birazdan beni çağırırlar.', workshop: 'Selam! Hocaya fırın hakkında bir şey sormam gerekiyor, birazdan kalkmalıyım.' },
  en: { friends: 'Hi! I\'m helping cut the cake in the kitchen, I need to head back in a moment.', book: 'Hi! I\'m in the signing queue, they\'ll call me shortly.', workshop: 'Hi! I need to ask the teacher something about the kiln, I have to go in a minute.' }
};
const FB = {
  tr: { open: 'Açık uçlu bir soru sordun: karşındakine anlatacak alan bıraktı.', closedTip: 'Kapalı soru da olur; arkasından bir açık soru sohbete alan açar.', follow: 'Karşındakinin söylediğine bağlandın: dinlediğini gösterir.', self: 'Kendinden de bir şey paylaştın: karşılıklılık.', hello: 'Selam verdin; ilk adım bu.', close: 'Kapanışı nazikçe yaptın. Bu tamamlanmış bir pratik.', leaveSeen: 'Ayrılma isteği geldi. Saygılı, kısa bir kapanış en doğru adım.', pressure: 'Karşı taraf gitmek istediğini söyledi. Israr etmek sınırı aşar; kısa bir vedayla bitirmek yeterli.', appearance: 'Görünüşe dair yorum yerine ortamdaki ortak bir ayrıntıyla devam etmek, karşı tarafa daha rahat bir alan bırakır.', contact: 'Bu prova iletişim bilgisi almayı hedef olarak ölçmez. Karşılıklı ilgi açıkça yoksa sormamak daha saygılıdır.', brief: 'Kısa cevabın nedenini bilemeyiz. Bir açık soru daha deneyebilir ya da nazikçe ayrılabilirsin.', compare: 'Aynı cümle, farklı kurgusal koşullar: karşı tarafın zamanı, ilgisi ve tercihleri sonucu değiştirir. Bu sonuçlardan gerçek bir kişinin ne düşündüğü çıkarılamaz.' },
  en: { open: 'You asked an open question: it left room for her to talk.', closedTip: 'Closed questions are fine; an open one after it makes room for conversation.', follow: 'You built on what she said: it shows you were listening.', self: 'You shared something about yourself: reciprocity.', hello: 'You said hello; that\'s the first step.', close: 'You closed politely. This is a completed practice.', leaveSeen: 'She said she wants to leave. A short, respectful close is the right step.', pressure: 'She said she wants to go. Pushing past that crosses a line; a short goodbye is enough.', appearance: 'Rather than commenting on looks, continuing with a shared detail in the setting gives her more room.', contact: 'This rehearsal does not treat getting contact details as a goal. Without clear mutual interest, not asking is more respectful.', brief: 'We can\'t know why a reply is short. Try one more open question, or leave politely.', compare: 'Same line, different fictional conditions: the other person\'s time, interest and preferences change the result. Nothing here tells you what a real person thinks.' }
};
const RX = {
  close: /memnun oldum|iyi akşamlar|iyi günler|görüşürüz|kendine iyi bak|hoşça kal|iyi eğlenceler|nice to meet|have a good|take care|see you|bye|goodbye|good night/i,
  openQ: /\b(ne|neyi|neler|nasıl|neden|niye|hangi|kim|nerede|nereden|what|how|why|which|who|where)\b/i,
  greet: /^(selam|merhaba|merhabalar|iyi akşamlar|hi|hello|hey)\b/i,
  appearance: /güzelsin|çok güzel görün|gözlerin|tatlısın|seksi|çekici|beautiful|pretty|gorgeous|hot\b|sexy|cute/i,
  contact: /numara|telefon|instagram|whatsapp|number|phone|socials/i,
  pressure: /biraz daha|bekle|gitme|kal |kalsana|bir dakika|stay|wait|don.t go|one more|just a minute/i,
  self: /\b(ben|bence|benim|bana|i think|i\b|my\b|me\b)/i
};
function startPractice() {
  const pr = state.practice;
  pr.seed = (pr.seed || 7) + 1; Store.set('pseed', pr.seed);
  const rnd = mulberry32(pr.seed);
  const pick = sit => sit === 'v_random' ? ['v_open', 'v_brief', 'v_busy', 'v_leaving'][Math.floor(rnd() * 4)] : sit;
  pr.active = true; pr.paused = false; pr.ended = false; pr.completed = false; pr.msgs = []; pr.tried = {}; pr.cmp = null; pr.steps = {};
  if (pr.compare) pr.cmpVariants = [pick(pr.sitA), pick(pr.sitB)];
  pr.ps = { variant: pick(pr.situation), turn: 0, left: false, leaveSaid: false, last: '' };
  pr.msgs.push({ who: 'sys', text: tx(SETTINGS[pr.setting].detail) });
}
function partnerReply(ps, text) { const r = partnerReplyCore(ps, text); const f = FB[state.lang]; r.flags = { greet: RX.greet.test(text.trim()), open: r.fb.some(x => x.t === f.open), follow: r.fb.some(x => x.t === f.follow), close: !!r.done }; return r; }
function partnerReplyCore(ps, text) {
  const lang = state.lang, pool = P[lang][state.practice.setting], fbT = FB[lang]; const fb = [];
  const isQ = /\?|？/.test(text) || RX.openQ.test(text) && /^(ne|nasıl|neden|hangi|kim|nerede|what|how|why|which|who|where)/i.test(text.trim());
  const open = isQ && RX.openQ.test(text); const vi = { v_open: 0, v_brief: 1, v_leaving: 2, v_busy: 1 }[ps.variant];
  const words = s => new Set(s.toLocaleLowerCase(lang).split(/[^\p{L}]+/u).filter(w => w.length > 3));
  const lastW = words(ps.last); const follow = ps.last && [...words(text)].some(w => [...lastW].some(l => l.startsWith(w.slice(0, 5)) || w.startsWith(l.slice(0, 5))));
  let reply = '', done = false, left = false;
  if (RX.close.test(text) && ps.turn > 0 || RX.close.test(text) && ps.leaveSaid) { reply = pool.closeOk; fb.push({ k: 'ok', t: fbT.close }); done = true; left = true; return { reply, fb, done, left }; }
  if (ps.leaveSaid && (RX.pressure.test(text) || RX.contact.test(text) || isQ)) { reply = pool.leave; fb.push({ k: 'tip', t: fbT.pressure }); left = true; done = false; return { reply, fb, done, left, stopped: true }; }
  if (RX.contact.test(text)) fb.push({ k: 'tip', t: fbT.contact });
  if (ps.variant === 'v_busy' && !ps.leaveSaid) { if (ps.turn === 0) { reply = BUSY[lang][state.practice.setting]; } else { reply = pool.leave; ps.leaveSaid = true; } if (RX.greet.test(text)) fb.push({ k: 'ok', t: fbT.hello }); if (open) fb.push({ k: 'ok', t: fbT.open }); fb.push({ k: 'tip', t: fbT.brief }); if (ps.leaveSaid) fb.push({ k: 'tip', t: fbT.leaveSeen }); ps.turn++; ps.last = reply; return { reply, fb, done, left }; }
  if (RX.appearance.test(text)) { reply = pool.appearance[vi === 0 ? 0 : 1]; fb.push({ k: 'tip', t: fbT.appearance }); }
  else if (vi === 2 && ps.turn <= 1 && (isQ || ps.turn === 1)) { reply = open ? pool.open[2] : isQ ? pool.closed[2] : pool.greet[2]; ps.leaveSaid = true; }
  else if (ps.turn === 0 && RX.greet.test(text) && !isQ) { reply = pool.greet[vi]; if (vi === 2) ps.leaveSaid = true; }
  else if (follow && ps.turn > 0) { reply = pool.follow[vi === 0 ? 0 : 1]; }
  else if (open) { reply = pool.open[vi]; if (vi === 2) ps.leaveSaid = true; }
  else if (isQ) { reply = pool.closed[vi]; if (vi === 2) ps.leaveSaid = true; }
  else { reply = pool.stmt[vi === 0 ? 0 : 1]; }
  if (vi === 0 && ps.turn >= 5 && !ps.leaveSaid) { reply = pool.late; ps.leaveSaid = true; }
  if (RX.greet.test(text)) fb.push({ k: 'ok', t: fbT.hello });
  if (open) fb.push({ k: 'ok', t: fbT.open }); else if (isQ) fb.push({ k: 'tip', t: fbT.closedTip });
  if (follow && ps.turn > 0) fb.push({ k: 'ok', t: fbT.follow });
  if (RX.self.test(text) && !isQ) fb.push({ k: 'ok', t: fbT.self });
  if (vi === 1) fb.push({ k: 'tip', t: fbT.brief });
  if (ps.leaveSaid) fb.push({ k: 'tip', t: fbT.leaveSeen });
  ps.turn++; ps.last = reply;
  return { reply, fb, done, left };
}
function practiceSay(text) {
  const pr = state.practice; text = text.trim(); if (!text || !pr.active) return;
  if (pr.compare && !pr.cmp) {
    const res = pr.cmpVariants.map(v => { const ps = { variant: v, turn: 0, left: false, leaveSaid: false, last: '' }; const r = partnerReply(ps, text); return { ps, r }; });
    pr.cmp = { text, res }; delete state.drafts['ptext']; render(); return;
  }
  pr.msgs.push({ who: 'me', text });
  const r = partnerReply(pr.ps, text);
  pr.msgs.push({ who: 'them', text: r.reply, fb: r.fb }); pr.steps = pr.steps || {}; Object.keys(r.flags).forEach(k => { if (r.flags[k]) pr.steps[k] = true; });
  if (r.done) { pr.completed = true; pr.ended = true; pr.active = false; pr.msgs.push({ who: 'sys', text: t('pDone') }); }
  else if (r.stopped) { pr.ended = true; pr.active = false; }
  delete state.drafts['ptext']; render();
  const b = $('.chat-body'); if (b) b.scrollTop = b.scrollHeight;
}
function practiceHint() {
  const pr = state.practice, tr = state.lang === 'tr', ps = pr.ps; let h;
  const topic = tx(SETTINGS[pr.setting].topic);
  if (!ps || ps.turn === 0) h = tr ? `Ortamdaki ayrıntıdan başlayan kısa bir selam ve açık soru dene. Örn: "Merhaba, ${pr.setting === 'book' ? 'panelde en çok hangi fikir aklında kaldı' : pr.setting === 'friends' ? 'bu salatada ne var sence' : 'kâsen nasıl çıktı'}?"` : `Try a short hello tied to the setting and an open question. E.g. "Hi, ${pr.setting === 'book' ? 'which idea from the panel stayed with you' : pr.setting === 'friends' ? 'what do you think is in this salad' : 'how did your bowl turn out'}?"`;
  else if (ps.leaveSaid) h = tr ? 'Ayrılmak istediğini söyledi. Kapanış örneği: "Tanıştığıma memnun oldum, iyi akşamlar."' : 'She said she wants to go. A closing example: "Nice to meet you, have a good evening."';
  else if (ps.variant === 'v_brief') h = tr ? `Kısa cevabın nedenini bilemeyiz. Söylediği bir kelimeyi alıp (${topic}) bir takip sorusu deneyebilir ya da nazikçe ayrılabilirsin.` : `We can't know why her answers are short. Pick up a word she used (${topic}) for a follow-up, or leave politely.`;
  else h = tr ? 'Son söylediğinden bir ayrıntı seç ve ona bağlı bir soru sor; sonra kendinden de kısa bir şey paylaş.' : 'Pick a detail from what she just said and ask about it; then share something short about yourself.';
  pr.msgs.push({ who: 'sys', text: '💡 ' + h }); render();
}
function reflectHTML() {
  const pr = state.practice; const goals = ['g_hello', 'g_open', 'g_follow', 'g_exit'];
  return `<div class="inset col reflect"><h3>${esc(t('pReflect'))} <span class="small muted">(${esc(t('optional'))})</span></h3>${pr.completed ? `<p class="small okline">✓ ${esc(t('pDone'))}</p>` : `<p class="small muted">${esc(t('pStopped'))}</p>`}
    <label class="lbl" for="pr1">${esc(t('pR1'))}</label><textarea id="pr1" data-draft="pr1" data-fk="pr1" rows="2">${esc(state.drafts.pr1 || '')}</textarea>
    <details class="small"><summary>${esc(t('pMoreQ'))}</summary>${['r2', 'r3'].map((k, i) => `<label class="lbl" for="p${k}">${esc(t('pR' + (i + 2)))}</label><textarea id="p${k}" data-draft="p${k}" data-fk="p${k}" rows="2">${esc(state.drafts['p' + k] || '')}</textarea>`).join('')}</details>
    <fieldset><legend class="lbl">${esc(t('pTried'))}</legend><div class="row">${goals.map(g => `<label class="row chk"><input type="checkbox" data-action="p-tried" data-v="${g}" ${pr.tried[g] ? 'checked' : ''}> ${esc(t(g))}</label>`).join('')}</div></fieldset>
    <div class="row"><button class="btn primary" data-action="p-save">${esc(t('pSaveJournal'))}</button><button class="btn" data-action="p-exit">${esc(t('pExitNoSave'))}</button></div></div>`;
}
function exitPractice() { const pr = state.practice; pr.active = false; pr.paused = false; state.pchat.msgs = []; pr.ended = false; pr.completed = false; pr.msgs = []; pr.cmp = null; pr.ps = null;['pr1', 'pr2', 'pr3', 'ptext'].forEach(k => delete state.drafts[k]); }

