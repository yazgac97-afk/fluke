/* ---------- notes: general, case, scene and branch attachments ---------- */
const NOTE_TYPES = ['general', 'case', 'scene', 'branch'];
const noteTags = txt => [...new Set((String(txt).match(/#[\p{L}\p{N}_-]+/gu) || []).map(x => fold(x)))];
function noteTargetLabel(nt) {
  const tg = nt.target || { type: 'general' };
  if (tg.type === 'general') return t('general');
  const c = byId(tg.caseId); const ct = c ? tx(c.title) : tg.caseId;
  if (tg.type === 'case') return `${t('nt_case')}: ${ct}`;
  if (tg.type === 'scene') { const s = c && c.scenes && c.scenes.find(x => x.id === tg.sceneId); return `${ct} › ${t('nt_scene')} ${s ? tx(s.date) : tg.sceneId}`; }
  if (tg.type === 'branch') { const bp = c && (c.branchPoints || []).find(x => x.id === tg.bpId); return `${ct} › ${t('hypLabel')} ${tg.branchId}${bp ? ' · ' + trunc(tx(bp.q), 50) : ''}`; }
  return '';
}
function noteItemHTML(nt, opts = {}) {
  const editing = state.editNote === nt.id; const dk = 'edit-' + nt.id;
  const inCtx = state.chat.noteCtx.includes(nt.id); const tg = nt.target || { type: 'general' };
  const link = tg.type !== 'general' && byId(tg.caseId) ? `<button class="linkbtn small" data-action="note-goto" data-id="${nt.id}">↩ ${esc(noteTargetLabel(nt))}</button>` : `<span class="small muted">${esc(noteTargetLabel(nt))}</span>`;
  const hyp = tg.type === 'branch' ? ` <span class="tag assume">${esc(t('hypLabel'))}</span>` : '';
  return `<article class="note" aria-label="${esc(t('noteLbl'))}"><div class="note-meta"><span class="ntype nt-${tg.type}">${esc(t('nt_' + tg.type))}</span>${hyp}${link}<span class="spacer"></span><span class="small muted">${esc(new Date(nt.updated || nt.created).toLocaleString(state.lang))}</span></div>
    ${editing ? `<textarea data-draft="${dk}" data-fk="${dk}" aria-label="${esc(t('edit'))}">${esc(state.drafts[dk] ?? nt.text)}</textarea><div class="row mt4"><button class="btn small primary" data-action="note-save-edit" data-id="${nt.id}">${esc(t('save'))}</button><button class="btn small" data-action="note-cancel">${esc(t('cancel'))}</button></div>`
      : `<div class="prose usertext">${esc(nt.text)}</div><div class="row mt4"><button class="btn small" data-action="note-edit" data-id="${nt.id}">${esc(t('edit'))}</button>${opts.noCtx ? '' : `<button class="btn small" data-action="note-ctx" data-id="${nt.id}" aria-pressed="${inCtx}">${esc(inCtx ? t('inCtx') : t('addToCtx'))}</button>`}<span class="spacer"></span><button class="btn small danger" data-action="note-del" data-id="${nt.id}">${esc(state.armedDelete === nt.id ? t('delConfirm') : t('del'))}</button></div>`}</article>`;
}
function notesFiltered() {
  const q = fold(state.drafts['nq'] || '').trim(); const f = state.drafts;
  const ty = f['nf-type'] || 'all', cs = f['nf-case'] || 'all', tag = f['nf-tag'] || 'all';
  const from = f['nf-from'] ? Date.parse(f['nf-from']) : null, to = f['nf-to'] ? Date.parse(f['nf-to']) + 864e5 : null;
  return state.notes.filter(n => {
    const tg = n.target || { type: 'general' }; const ts = n.updated || n.created;
    if (ty !== 'all' && tg.type !== ty) return false;
    if (cs !== 'all' && tg.caseId !== cs) return false;
    if (tag !== 'all' && !noteTags(n.text).includes(tag)) return false;
    if (from && ts < from) return false; if (to && ts >= to) return false;
    return !q || fold(n.text).includes(q) || fold(noteTargetLabel(n)).includes(q);
  }).sort((a, b) => (b.updated || b.created) - (a.updated || a.created));
}
function notesViewHTML() {
  const list = notesFiltered(); const f = state.drafts;
  const cases = [...new Set(state.notes.map(n => n.target && n.target.caseId).filter(Boolean))].filter(byId);
  const tags = [...new Set(state.notes.flatMap(n => noteTags(n.text)))].sort();
  const anyFilter = ['nq', 'nf-type', 'nf-case', 'nf-tag', 'nf-from', 'nf-to'].some(k => f[k] && f[k] !== 'all');
  const sel = (k, opts) => `<select data-draft="${k}" data-fk="${k}" data-rerender="1" aria-label="${esc(t(k.replace('nf-', 'nfl_')))}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${(f[k] || 'all') === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  return `<div class="reading col"><section class="panel"><div class="phead"><h2>${esc(t('notesTitle'))}</h2><span class="spacer"></span><button class="btn small" data-action="export-transfer">${esc(t('exportData'))}</button><button class="btn small" data-action="import-open">${esc(t('importData'))}</button></div>
    <div class="pbody col">
      <div class="inset"><label class="lbl" for="gn">${esc(t('newNote'))}</label><textarea id="gn" data-draft="gnote" data-fk="gnote" placeholder="${esc(t('notePh'))}">${esc(f['gnote'] || '')}</textarea>
        <div class="row mt8"><button class="btn small primary" data-action="save-general-note">${esc(t('save'))}</button><span class="small muted">${esc(t('tagHint'))}</span></div></div>
      <div class="filters" role="group" aria-label="${esc(t('filters'))}">
        <input type="search" data-draft="nq" data-fk="nq" data-rerender="1" value="${esc(f['nq'] || '')}" placeholder="${esc(t('searchNotes'))}" aria-label="${esc(t('searchNotes'))}">
        ${sel('nf-type', [['all', t('nfAllTypes')], ...NOTE_TYPES.map(x => [x, t('nt_' + x)])])}
        ${sel('nf-case', [['all', t('nfAllCases')], ...cases.map(id => [id, tx(byId(id).title)])])}
        ${tags.length ? sel('nf-tag', [['all', t('nfAllTags')], ...tags.map(x => [x, x])]) : ''}
        <label class="small datef">${esc(t('nfl_from'))}<input type="date" data-draft="nf-from" data-fk="nf-from" data-rerender="1" value="${esc(f['nf-from'] || '')}"></label>
        <label class="small datef">${esc(t('nfl_to'))}<input type="date" data-draft="nf-to" data-fk="nf-to" data-rerender="1" value="${esc(f['nf-to'] || '')}"></label>
        ${anyFilter ? `<button class="btn small" data-action="nf-clear">${esc(t('clearFilters'))}</button>` : ''}
      </div>
      <div class="small muted" role="status">${esc(t('resultCount', list.length, state.notes.length))}</div>
      ${list.length ? list.map(n => noteItemHTML(n)).join('') : `<div class="empty"><strong>${esc(state.notes.length ? t('noNotesMatch') : t('noNotes'))}</strong><div class="small muted">${esc(state.notes.length ? t('noNotesMatchHint') : t('noNotesHint'))}</div></div>`}
    </div></section></div>`;
}
async function addNote(text, target, draftKey) {
  if (!String(text).trim()) { toast(t('emptyField'), 'err'); return false; }
  const nt = { id: uid(), schemaVersion: SCHEMA_VERSION, text: String(text), created: Date.now(), updated: Date.now(), target };
  state.notes.push(nt);
  if (await persist('notes', state.notes)) { if (draftKey) { delete state.drafts[draftKey]; saveDraftsSoon(); } toast(t('saved'), 'ok'); return true; }
  state.notes = state.notes.filter(x => x.id !== nt.id); return false; /* text stays in the editor draft */
}
/* attachment chip on note editors: prefilled from the origin (scene, branch, case); the user can remove it */
function attachChip(key, target) {
  const off = state.drafts['att-' + key] === 'off';
  const label = noteTargetLabel({ target });
  return off ? `<span class="chip muted">${esc(t('nt_general'))}<button data-action="att-on" data-key="${esc(key)}" aria-label="${esc(t('attachAgain'))}">↺</button></span>`
    : `<span class="chip"><span aria-hidden="true">🔗</span> ${esc(label)}<button data-action="att-off" data-key="${esc(key)}" aria-label="${esc(t('remove') + ': ' + label)}">✕</button></span>`;
}
const attachTarget = (key, target) => (state.drafts['att-' + key] === 'off' ? { type: 'general' } : target);
