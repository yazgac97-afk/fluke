"""Browser regression suite for the shared web bundle (acceptance walkthrough, spec section 16 steps 1-10).
Runs against dist/web/index.html (or FLUKE_URL). Uses Playwright's Chromium, or CHROME_PATH if set.
Writes a JSON report to dist/e2e-report.json and exits 1 on any failure."""
import json, os, sys, time, pathlib, re
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
URL = os.environ.get('FLUKE_URL') or (ROOT / 'dist' / 'web' / 'index.html').as_uri()
RESULTS = []
def check(name, cond, detail=''):
    RESULTS.append({'check': name, 'pass': bool(cond), 'detail': str(detail)[:300]})
    print(('PASS ' if cond else 'FAIL ') + name + (f' — {detail}' if detail and not cond else ''))
def S(pg, expr): return pg.evaluate(f'() => {{ const s = window.__atlas.state; return {expr}; }}')
def skip_tour(pg):
    if pg.locator('[data-action=tour-skip]').count(): pg.click('[data-action=tour-skip]')
def fresh(ctx, url=URL, w=1440, h=900):
    pg = ctx.new_page(); pg.set_viewport_size({'width': w, 'height': h})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.errs = errs
    pg.goto(url); pg.wait_for_function('() => window.__atlas && document.querySelector(".app")')
    return pg

def set_theme(pg, th):
    # v0.3: the theme lives in Settings (the Trader Math top bar has no theme menu)
    pg.click('.tm-foot [data-action=settings-open]'); pg.check(f'.dialog input[data-action=set-theme][value="{th}"]'); pg.keyboard.press('Escape'); pg.wait_for_timeout(50)

def main():
    with sync_playwright() as p:
        kw = {'args': ['--no-sandbox']}
        if os.environ.get('CHROME_PATH'): kw['executable_path'] = os.environ['CHROME_PATH']
        b = p.chromium.launch(**kw)
        ctx = b.new_context(accept_downloads=True)
        pg = fresh(ctx)

        # ---- 1. fresh start: Turkish, dark, Kyoto first scene, paused; play/pause/scrub/skip/speed/open from catalog
        check('1.1 first launch is Turkish', S(pg, 's.lang') == 'tr' and pg.evaluate('document.documentElement.lang') == 'tr')
        check('1.2 first launch is Trader Math (light)', pg.evaluate('document.documentElement.dataset.theme') == 'tm')
        check('1.3 opens Kyoto scene 1 paused', S(pg, '[s.caseId, s.sceneIdx, s.playing]') == ['kyoto-kokura-1945', 0, False])
        vis = pg.evaluate('''() => { const ok = sel => { const e = document.querySelector(sel); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.top >= 0 && r.bottom <= innerHeight; }; return { title: ok('.case-head h1'), date: ok('.scene-date'), place: ok('.scene-place'), num: ok('.chipx'), src: ok('.controls [data-action=open-source]'), play: ok('.playbtn'), tl: ok('.timeline') }; }''')
        check('1.4 title, date, place, scene number, source entry, player and timeline visible without scrolling', all(vis.values()), vis)
        check('1.5 three-step intro is shown and small', pg.locator('.tour').count() == 1 and pg.locator('.tour').bounding_box()['height'] < 140)
        pg.click('.playbtn'); check('1.6 play', S(pg, 's.playing') is True)
        pg.click('.playbtn'); check('1.7 pause', S(pg, 's.playing') is False)
        pg.evaluate('() => { const r = document.querySelector(".tl-scrub"); r.value = 3; r.dispatchEvent(new Event("input", { bubbles: true })); }')
        check('1.8 scrub to scene 4', S(pg, 's.sceneIdx') == 3)
        pg.click('.controls [data-action=next]'); check('1.9 skip forward', S(pg, 's.sceneIdx') == 4)
        pg.click('.controls [data-action=prev]'); check('1.10 skip back', S(pg, 's.sceneIdx') == 3)
        pg.select_option('.controls select[data-action=speed]', '2'); check('1.11 speed 2×', S(pg, 's.speed') == 2)
        pg.click('.controls [data-action=restart]'); check('1.12 restart', S(pg, 's.sceneIdx') == 0)
        pg.click('[data-action=tour-skip]'); check('1.13 intro dismissible', pg.locator('.tour').count() == 0)
        pg.click('.controls [data-action=dialog][data-v=scenes]'); pg.click('[data-action=scene-pick][data-i="2"]')
        check('1.14 scene list opens a scene', S(pg, 's.sceneIdx') == 2 and S(pg, 's.dialog') is None)
        pg.click('[data-action=ch-all][data-v="1"]'); pg.click('[data-action=open-case][data-id=lost-order-1862]')
        check('1.15 a known case opens from the catalog', S(pg, '[s.caseId, s.sceneIdx]') == ['lost-order-1862', 0])
        pg.click('[data-action=open-case][data-id=kyoto-kokura-1945]')

        # ---- 2. knowledge switch resets per scene; source and narration belong to the active scene
        pg.click('[data-action=know][data-v=now]'); check('2.1 switch to Today', S(pg, 's.know') == 'now')
        pg.click('.controls [data-action=next]'); check('2.2 a new scene opens in At the time', S(pg, 's.know') == 'then' and S(pg, 's.sceneIdx') == 1)
        same = pg.evaluate('''() => { const s = __atlas.state; const c = __atlas.CASES.find(x => x.id === s.caseId); const sc = c.scenes[s.sceneIdx];
          const pdf = [...new Set(sc.refs.filter(r => r.s === 'book' && r.pdf).map(r => r.pdf))].sort((a,b)=>a-b);
          return { obs: document.querySelector('.obs .prose').textContent === (s.lang === 'tr' ? sc.observed.tr : sc.observed.en), pg: document.querySelector('.pagebox .pg').textContent.includes(String(pdf[0])), scn: document.querySelector('.pagebox').textContent.includes(String(s.sceneIdx + 1)) }; }''')
        check('2.3 narration and source card belong to the active scene', all(same.values()), same)

        # ---- 3. Kyoto disputed date + causal link
        pg.click('.controls [data-action=restart]'); pg.click('.playbtn')
        pg.click('.disputed')
        check('3.1 opening a disputed detail pauses playback', S(pg, 's.playing') is False)
        txt = pg.locator('.dispute').inner_text()
        check('3.2 competing accounts side by side with attribution', pg.locator('.dispute .account').count() == 2 and 'Writers in Kyoto' in txt and 'Cary' in txt, txt[:200])
        check('3.3 unresolved point stated', 'Çözülmemiş nokta' in txt)
        check('3.4 dispute shown in the retrospective view', S(pg, 's.know') == 'now')
        check('3.5 review state is not promoted (snippet/cited/conflict labels)', 'okunmadı' in txt and 'çelişen' in txt)
        pg.click('[data-action=stage-tab][data-v=causes]'); pg.click('[data-action=edge-list]')
        pg.click('.edge-list button[data-id=e2]')
        card = pg.locator('.edge-card').inner_text()
        check("3.6 Kyoto visit → objection is labelled Klaas's interpretation", "Klaas'ın yorumu" in card and 'Zaman sırası' in card, card[:120])
        pg.click('.edge-card [data-action=goto-scene-tab]')
        pg.click('[data-action=stage-tab][data-v=causes]')
        check('3.7 selected edge survives scene navigation', S(pg, 's.edgeId') == 'e2' and pg.locator('.edge-card').count() == 1)
        check('3.8 edge list is a keyboard alternative', pg.locator('.edge-list button').count() == 9)

        # ---- 4. Kokura comparison
        pg.click('[data-action=stage-tab][data-v=alt]'); pg.click('[data-action=bp][data-id=bp-cloud]')
        check('4.1 shared history appears once (collapsed)', pg.locator('details.shared').count() == 1 and not pg.evaluate('document.querySelector("details.shared").open'))
        check('4.2 historical flow and two hypothetical branches', pg.locator('.path-col.hist').count() == 1 and pg.locator('.path-col.hyp').count() == 2)
        check('4.3 assumptions and uncertainty on each branch card', pg.locator('.card.hypc').count() == 2 and 'Ek varsayım' in pg.locator('.card.hypc').first.inner_text())
        check('4.4 compact comparison summary', pg.locator('.cmp-sum').count() == 1)
        pg.fill('#bn-kyoto-kokura-1945-bp-cloud-C', 'Kokura notu: görüş belirsizliği önemli.')
        pg.click('[data-action=save-branch-note][data-b=C]')
        n = S(pg, 's.notes[s.notes.length-1]')
        check('4.5 branch note saved with its origin', n and n['target'] == {'type': 'branch', 'caseId': 'kyoto-kokura-1945', 'bpId': 'bp-cloud', 'branchId': 'C'}, n)
        pg.fill('#en-kyoto-kokura-1945-bp-cloud-C', 'deney notu')
        pg.click('[data-action=save-exp][data-b=C]')
        x = S(pg, 's.exps[0]')
        check('4.6 experiment keeps the hypothetical label', x and x['hypothetical'] is True and x['label']['en'] == 'Hypothetical scenario' and x['schemaVersion'] == 2 and x['sceneId'] == 'k8', x and x.get('label'))
        with pg.expect_download() as dl: pg.click('[data-action=export-one]')
        doc = json.loads(pathlib.Path(dl.value.path()).read_text(encoding='utf-8'))
        e0 = doc['experiments'][0]
        check('4.7 exported experiment: schema, IDs, assumptions, source refs, note, label', doc['schemaVersion'] == 2 and e0['caseId'] == 'kyoto-kokura-1945' and e0['sceneId'] == 'k8' and e0['assumptions'] and e0['sourceRefs'] and e0['personalNote'] == 'deney notu' and 'Hypothetical' in doc['label'])
        check('4.8 shared history in export is marked sourced, branch steps hypothetical', all(h['sourced'] for h in e0['sharedHistory']) and all(st['hypothetical'] for st in e0['steps'] if 'aynı' not in st['text'].lower()))

        # toy model reproducibility
        pg.evaluate('document.querySelectorAll("details.inset").forEach(d => d.open = true)')
        pg.fill('#toy-p', '0.2'); pg.fill('#toy-seed', '7'); pg.click('[data-action=toy-run]'); o1 = pg.locator('#toy-out').inner_text()
        pg.click('[data-action=toy-run]'); o2 = pg.locator('#toy-out').inner_text()
        check('5.4 same seed reproduces the toy model; output labelled as illustration', o1 == o2 and 'Örnekleme' in o1 and 'seed=7' in o1)

        # ---- 5. Concept lab
        pg.click('[data-action=view][data-v=concepts]')
        for _ in range(5): pg.click('[data-action=sens-step]')
        check('5.1 sensitivity steps', S(pg, 's.concept.sens.a.length') == 6)
        pg.click('[data-action=sens-table]'); check('5.1b values table', pg.locator('.tbl caption').filter(has_text='Adım adım').count() == 1)
        pg.click('[data-action=sens-reset]'); check('5.1c reset', S(pg, 's.concept.sens.a.length') == 1)
        pg.fill('#sxb', '0.2'); pg.dispatch_event('#sxb', 'change'); pg.click('[data-action=sens-step]')
        check('5.1d zero difference handled on the log scale', 'tam olarak 0' in pg.locator('figure.chart-box').nth(1).inner_text())
        pg.click('[data-action=concept-tab][data-v=path]'); pg.click('[data-action=path-pick][data-v=B]')
        dis = pg.locator('[data-action=path-pick][disabled]').count()
        check('5.2 path dependence: closed options disabled with a reason', dis >= 2 and pg.locator('.why').count() >= 2)
        pg.click('[data-action=path-back]'); check('5.2b back one choice', S(pg, 's.concept.path.length') == 0)
        pg.click('[data-action=concept-tab][data-v=hind]'); pg.click('[data-action=hind-next]'); pg.fill('#h1', 'Rejimler ayakta kalır'); pg.click('[data-action=hind-reveal]')
        check('5.3 hindsight: predictions shown unchanged beside the outcome', 'Rejimler ayakta kalır' in pg.locator('.grid2').inner_text() and S(pg, 's.concept.hind.stage') == 2)
        check('5.3b return to related case', pg.locator('.center [data-action=open-case][data-id=arab-spring-2010]').count() == 1)
        pg.click('[data-action=hind-reset]'); check('5.3c reset', S(pg, 's.concept.hind.stage') == 0)

        # ---- 6. Practice
        pg.click('[data-action=view][data-v=practice]')
        pg.click('[data-action=p-setting][data-v=book]'); pg.select_option('select[data-action=p-sit]', 'v_leaving'); pg.click('[data-action=p-start]')
        pg.fill('textarea[data-draft=ptext]', 'Merhaba, panelde en çok hangi fikir aklında kaldı?'); pg.click('[data-action=p-say]')
        pg.fill('textarea[data-draft=ptext]', 'Tanıştığıma memnun oldum, iyi akşamlar.'); pg.click('[data-action=p-say]')
        check('6.1 courteous closing completes the session', S(pg, 's.practice.completed') is True)
        pg.click('[data-action=p-save]'); check('6.2 explicit save to the private journal', S(pg, 's.journal.length') == 1)
        pg.click('[data-action=p-start]'); pg.fill('textarea[data-draft=ptext]', 'GİZLİ-PRATİK-CÜMLESİ'); pg.click('[data-action=p-say]')
        pg.click('[data-action=p-pause]'); check('6.3 pause', S(pg, 's.practice.paused') is True)
        pg.click('.paused [data-action=p-exit]'); check('6.4 exit without saving', S(pg, 's.journal.length') == 1 and S(pg, 's.practice.active') is False)
        pg.click('[data-action=view][data-v=atlas]')
        atlas_chat = json.dumps(S(pg, 's.chat'), ensure_ascii=False); payload = json.dumps(pg.evaluate('() => __atlas.outboundPayload("x")'), ensure_ascii=False)
        check('6.5 practice text never enters an atlas chat or payload', 'GİZLİ' not in atlas_chat and 'GİZLİ' not in payload and 'panelde' not in atlas_chat)

        # ---- 7. TR/EN × Dark/Light/System/High contrast, changes while playing and with a draft
        pg.click('[data-action=stage-tab][data-v=scene]'); pg.fill('textarea[data-draft^="scene-"]', 'taslak not'); pg.click('.playbtn')
        pg.click('.tm-side [data-action=lang][data-v=en]')
        check('7.1 language change keeps playback', S(pg, 's.playing') is True and S(pg, 's.lang') == 'en')
        check('7.2 draft survives language change', pg.locator('textarea[data-draft^="scene-"]').input_value() == 'taslak not')
        check('7.3 English UI', 'known' in pg.locator('.knowbox').inner_text().lower() and 'Scene' in pg.locator('.chipx').first.inner_text(), pg.locator('.knowbox').inner_text()[:80])
        for th, exp in [('light', 'light'), ('contrast', 'contrast'), ('dark', 'dark')]:
            set_theme(pg, th); check(f'7.4 theme {th} while playing', pg.evaluate('document.documentElement.dataset.theme').startswith(exp) and S(pg, 's.playing') is True)
        pg.emulate_media(color_scheme='light'); set_theme(pg, 'system')
        check('7.5 System follows OS (light)', pg.evaluate('document.documentElement.dataset.theme') == 'light')
        pg.emulate_media(color_scheme='dark'); pg.wait_for_timeout(100)
        check('7.6 System reacts to OS change', pg.evaluate('document.documentElement.dataset.theme') == 'dark')
        set_theme(pg, 'light'); pg.emulate_media(color_scheme='dark'); pg.wait_for_timeout(100)
        check('7.7 explicit theme ignores OS change', pg.evaluate('document.documentElement.dataset.theme') == 'light')
        pg.click('.playbtn'); pg.click('.tm-side [data-action=lang][data-v=tr]'); set_theme(pg, 'dark')
        prefs = pg.evaluate('JSON.parse(localStorage.getItem("fa.prefs"))')
        check('7.8 explicit preference persisted', prefs['theme'] == 'dark' and prefs['lang'] == 'tr')
        pg.close()

        # migration of v0 prototype prefs + resume restored paused
        mctx = b.new_context(); mctx.add_init_script('''if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.clear(); localStorage.setItem("fa.prefs", JSON.stringify({lang:"en",theme:"light",motion:"normal",tourDone:true})); localStorage.setItem("fa.resume", JSON.stringify({view:"atlas",caseId:"kyoto-kokura-1945",sceneIdx:6,stageTab:"alt",bpId:"bp-cloud"})); }''')
        mg = mctx.new_page(); mg.goto(URL); mg.wait_for_function('() => window.__atlas')
        check('7.9 v0 prefs migrated: language kept, Trader Math look applied once', S(mg, '[s.lang, s.theme]') == ['en', 'tm'] and mg.evaluate('document.documentElement.dataset.theme') == 'tm')
        check('7.10 returning user resumes view and scene, paused', S(mg, '[s.sceneIdx, s.stageTab, s.bpId, s.playing]') == [6, 'alt', 'bp-cloud', False])
        mctx.close()

        # ---- 8. widths, focus, touch targets, dismissal, reduced motion, fold resize
        for w, h in [(360, 740), (390, 844), (412, 915), (768, 1024), (884, 1104), (1100, 800), (1280, 800), (1440, 900)]:
            q = fresh(ctx, w=w, h=h); q.evaluate('() => { __atlas.state.tourDone = true; __atlas.render(); }')
            ov = q.evaluate('() => ({ doc: document.documentElement.scrollWidth - innerWidth, center: (() => { const c = document.querySelector(".center"); return c.scrollWidth - c.clientWidth; })() })')
            check(f'8.1 {w}px: no page-wide horizontal scroll', ov['doc'] <= 0 and ov['center'] <= 1, ov)
            bb = q.locator('.playbtn').bounding_box()
            check(f'8.2 {w}px: play control reachable without scrolling', bb and bb['y'] + bb['height'] <= h, bb)
            if w < 700:
                small = q.evaluate('() => [...document.querySelectorAll(".bottombar button, .controls button, .toolbar button, .toolbar select")].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.width < 44 || r.height < 44); }).map(e => e.textContent.trim() + ":" + Math.round(e.getBoundingClientRect().width) + "x" + Math.round(e.getBoundingClientRect().height))')
                check(f'8.3 {w}px: touch targets ≥ 44 px', not small, small)
                q.click('.ctxbar [data-v=catalog]'); check(f'8.4 {w}px: catalog drawer has title and close', q.locator('.drawer-head h2').count() == 1)
                q.keyboard.press('Escape'); check(f'8.5 {w}px: drawer dismissed by Escape/Back', S(q, 's.drawer') is None)
            if w == 884:
                q.click('[data-action=stage-tab][data-v=alt]'); q.click('[data-action=bp][data-id=bp-cloud]'); q.fill('#bn-kyoto-kokura-1945-bp-cloud-D', 'katlanır taslak')
                q.set_viewport_size({'width': 1280, 'height': 800}); q.wait_for_timeout(150)
                q.set_viewport_size({'width': 390, 'height': 844}); q.wait_for_timeout(150); q.set_viewport_size({'width': 884, 'height': 1104}); q.wait_for_timeout(150)
                check('8.6 fold/unfold keeps case, tab, branch point and draft', S(q, '[s.caseId, s.stageTab, s.bpId, s.drafts["bn-kyoto-kokura-1945-bp-cloud-D"]]') == ['kyoto-kokura-1945', 'alt', 'bp-cloud', 'katlanır taslak'])
            check(f'8.7 {w}px: no script errors', not q.errs, q.errs)
            q.close()
        q = fresh(ctx); q.keyboard.press('Tab'); oc = q.evaluate('() => getComputedStyle(document.activeElement).outlineStyle')
        check('8.8 visible keyboard focus', oc not in ('none', ''), oc)
        q.close()
        rm = b.new_context(reduced_motion='reduce'); r = fresh(rm); r.click('.controls [data-action=next]')
        check('8.9 reduced motion: stable year, no animation', r.evaluate('document.documentElement.dataset.motion') == 'reduced' and r.locator('.yr-tick').count() == 0)
        rm.close()

        # ---- 9. storage failure keeps typed text; export/import with duplicate handling
        f = fresh(ctx, url=URL + '?failstore=1'); skip_tour(f); f.click('[data-action=stage-tab][data-v=scene]')
        n0 = S(f, 's.notes.length'); f.fill('textarea[data-draft^="scene-"]', 'kaybolmamalı'); f.click('[data-action=save-scene-note]')
        check('9.1 failed write keeps the editor text', f.locator('textarea[data-draft^="scene-"]').input_value() == 'kaybolmamalı' and S(f, 's.notes.length') == n0 and f.locator('.toast.err').count() >= 1)
        f.close()
        ctx9 = b.new_context(accept_downloads=True); g = fresh(ctx9); skip_tour(g)
        g.fill('textarea[data-draft^="scene-"]', 'aktarılacak not #kyoto'); g.click('[data-action=save-scene-note]')
        g.click('[data-action=stage-tab][data-v=alt]'); g.click('[data-action=save-exp][data-b=A]')
        with g.expect_download() as dl: g.click('[data-action=view][data-v=notes]'); g.click('.phead [data-action=export-transfer]')
        tf = str(ROOT / 'dist' / 'e2e-transfer.json'); dl.value.save_as(tf); tdoc = json.loads(pathlib.Path(tf).read_text(encoding='utf-8'))
        check('9.2 transfer file is versioned and complete', tdoc['format'] == 'fluke-atlas-transfer' and tdoc['schemaVersion'] == 2 and len(tdoc['notes']) == 1 and len(tdoc['experiments']) == 1 and tdoc.get('practiceJournal') is None)
        g.close(); ctx9.close(); ctx9 = b.new_context(accept_downloads=True); g = fresh(ctx9); skip_tour(g)
        check('9.2b a separate storage container starts empty', S(g, '[s.notes.length, s.exps.length]') == [0, 0])
        g.click('[data-action=view][data-v=notes]')
        with g.expect_file_chooser() as fc: g.click('.phead [data-action=import-open]')
        fc.value.set_files(tf); g.wait_for_selector('.dlg-import')
        check('9.3 import preview shows counts', 'Yeni' in g.locator('.dialog').inner_text())
        g.click('[data-action=import-apply]')
        nt = S(g, 's.notes[0]')
        check('9.4 imported note keeps its origin and text', nt and nt['target']['sceneId'] == 'k1' and nt['text'] == 'aktarılacak not #kyoto' and S(g, 's.exps[0].label.en') == 'Hypothetical scenario')
        with g.expect_file_chooser() as fc: g.click('.phead [data-action=import-open]')
        fc.value.set_files(tf); g.wait_for_selector('.dlg-import'); g.click('[data-action=import-apply]')
        check('9.5 re-import does not duplicate', S(g, '[s.notes.length, s.exps.length]') == [1, 1])
        bad = pathlib.Path(tf).with_name('bad.json'); bad.write_text('{"notes": [ {"id": 5} ', encoding='utf-8')
        with g.expect_file_chooser() as fc: g.click('.phead [data-action=import-open]')
        fc.value.set_files(str(bad)); g.wait_for_selector('.dlg-import')
        check('9.6 malformed file rejected, data preserved', g.locator('.dialog .msg.err').count() == 1 and S(g, 's.notes.length') == 1)
        g.keyboard.press('Escape')
        check('9.7 Back closes the dialog first', S(g, 's.dialog') is None)
        ctx9.close()

        # ---- 10. offline: local assistant at first launch; remote preview canceled sends nothing
        off = b.new_context(offline=True, accept_downloads=True); o = fresh(off); skip_tour(o)
        o.click('.toolbar [data-action=insp-toggle][data-v=assistant]'); o.click('[data-action=ctx-act]')
        check('10.1 local assistant answers offline from the scene', 'Ekim 1926' in o.locator('.msgs').inner_text() and len(o.errs) == 0)
        off.close()
        rc = b.new_context(); hits = []
        def handler(route):
            hits.append(route.request.post_data); body = json.loads(route.request.post_data)
            if body['question'] == 'boom': route.fulfill(status=500, body='x')
            else: route.fulfill(status=200, content_type='application/json', body=json.dumps({'answer': [{'text': 'Sahte sunucu yanıtı', 'label': 'event'}, {'text': '<img src=x onerror=alert(1)>'}]}))
        rc.route('https://mock.fluke.test/**', handler)
        r = fresh(rc); skip_tour(r)
        r.evaluate('() => { const s = __atlas.state; s.remote = { url: "https://mock.fluke.test/api", enabled: true, practice: false }; s.drafts["chat-prov"] = "remote"; s.rightTab = "assistant"; __atlas.render(); }')
        r.fill('textarea[data-draft=chat]', 'Bu sahnede ne oldu?'); r.click('[data-action=send]')
        dlgt = r.locator('.dlg-remote').inner_text()
        check('10.2 remote send shows destination and exact payload first', 'mock.fluke.test' in dlgt and '"question": "Bu sahnede ne oldu?"' in dlgt and 'bookText' in dlgt)
        r.click('[data-action=remote-cancel]')
        check('10.3 canceling the preview sends nothing', len(hits) == 0 and r.locator('textarea[data-draft=chat]').input_value() == 'Bu sahnede ne oldu?')
        r.click('[data-action=send]'); r.click('[data-action=remote-approve]'); r.wait_for_selector('.msg.bot.ai')
        ai = r.locator('.msg.bot.ai').inner_text()
        check('10.4 approved request answered; output shown as plain text and marked AI', len(hits) == 1 and 'Sahte sunucu yanıtı' in ai and '<img' in ai and r.locator('.msg.bot.ai img').count() == 0)
        r.fill('textarea[data-draft=chat]', 'boom'); r.click('[data-action=send]'); r.click('[data-action=remote-approve]'); r.wait_for_selector('.msg.err')
        check('10.5 server error offers retry and local fallback', r.locator('[data-action=chat-retry]').count() == 1 and r.locator('[data-action=chat-local]').count() == 1)
        sent = json.loads(hits[0])
        check('10.6 payload excludes book text, unselected notes and practice', 'notes' not in sent['context'] and 'practice' not in sent['context'] and 'bookText' in sent['excluded'])
        rc.close()
        # 10.7 real HTTP round trip through the server boundary (mock mode, no provider key anywhere)
        import subprocess, socket
        srv = subprocess.Popen(['node', str(ROOT / 'server' / 'atlas-assistant-server.mjs'), '--mock'], env={**os.environ, 'PORT': '8799'}, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        try:
            for _ in range(50):
                try: socket.create_connection(('127.0.0.1', 8799), 0.2).close(); break
                except OSError: time.sleep(0.1)
            mc = b.new_context(); m = fresh(mc); skip_tour(m)
            m.evaluate('() => { const s = __atlas.state; s.remote = { url: "http://127.0.0.1:8799/api/assistant", enabled: true, practice: false }; s.drafts["chat-prov"] = "remote"; s.rightTab = "assistant"; __atlas.render(); }')
            m.fill('textarea[data-draft=chat]', 'Ne oldu?'); m.click('[data-action=send]'); m.click('[data-action=remote-approve]'); m.wait_for_selector('.msg.bot.ai', timeout=15000)
            check('10.7 mock server round trip through the server boundary', '[mock]' in m.locator('.msg.bot.ai').inner_text())
            m.fill('textarea[data-draft=chat]', 'error'); m.click('[data-action=send]'); m.click('[data-action=remote-approve]'); m.wait_for_selector('.msg.err', timeout=15000)
            check('10.8 mock server error is reported, local use continues', m.locator('[data-action=chat-local]').count() == 1)
            mc.close()
        finally:
            srv.terminate()
        b.close()

    fails = [x for x in RESULTS if not x['pass']]
    out = ROOT / 'dist' / 'e2e-report.json'; out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps({'url': URL, 'total': len(RESULTS), 'passed': len(RESULTS) - len(fails), 'results': RESULTS}, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'\n{len(RESULTS) - len(fails)}/{len(RESULTS)} passed')
    sys.exit(1 if fails else 0)

if __name__ == '__main__':
    main()
