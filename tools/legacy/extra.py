import asyncio, json
from playwright.async_api import async_playwright
URL='file:///home/claude/atlas/dist/index.html'
R=[]
def ok(n,c,i=''): R.append(c); print(('PASS ' if c else 'FAIL ')+n+(' — '+str(i) if i else ''))
async def st(pg,e): return await pg.evaluate(f'() => {{ const s = window.__atlas.state; return {e}; }}')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':1280,'height':860},accept_downloads=True); pg=await ctx.new_page(); errs=[]
        pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(300)
        # keyboard
        await pg.click('.stage-visual'); await pg.keyboard.press('ArrowRight'); await pg.keyboard.press('ArrowRight')
        ok('Keyboard → advances', await st(pg,'s.sceneIdx===2'))
        await pg.keyboard.press('Home'); ok('Keyboard Home restarts', await st(pg,'s.sceneIdx===0'))
        await pg.keyboard.press(' '); ok('Space plays', await st(pg,'s.playing')); await pg.keyboard.press(' '); ok('Space pauses', await st(pg,'!s.playing'))
        # scrub
        await pg.locator('input[data-action=scrub]').fill('5'); ok('Scrub slider jumps', await st(pg,'s.sceneIdx===5'))
        # play then theme change keeps position
        await pg.click('[data-action=toggle-play]'); await pg.click('[data-action=theme][data-v=light]')
        ok('Theme change keeps scene + play state', await st(pg,'s.sceneIdx===5 && s.playing')); await pg.click('[data-action=toggle-play]')
        # know now / then
        await pg.click('[data-action=know][data-v=now]'); kb=await pg.inner_text('.knowbox'); ok('Now view shows hindsight', 'Bugün bilinen' in kb)
        await pg.click('[data-action=next]'); ok('Next scene resets to "then" view', await st(pg,"s.know==='then'"))
        # reduced motion
        await pg.click('[data-action=settings]'); await pg.click('[data-action=motion]'); ok('Reduced motion class', await pg.locator('.app.reduce').count()==1); await pg.click('[data-action=settings]')
        # demo variety: different questions -> different answers
        await pg.click('[data-action=right-tab][data-v=assistant]')
        answers=[]
        for q in ['Bu sahne ne zaman ve nerede?','O sırada ne biliyorlardı?','Kaynaklar nerede çelişiyor?','Bu sahnenin kaynağı ne?','Kapsam nedir, kaç vaka var?']:
            await pg.fill('textarea[data-draft=chat]',q); await pg.click('[data-action=send]'); answers.append(await pg.locator('.msg.bot').last.inner_text())
        ok('Demo answers differ per question', len(set(answers))==len(answers))
        ok('Coverage answer uses live data', '107' in answers[-1] and '24' in answers[-1], answers[-1][:120])
        # remove context chip -> outbound with remote provider
        await pg.select_option('select[data-action=chat-provider]','remote')
        ok('Remote provider shows outbound payload', await pg.locator('.outbound').count()==1)
        pre=await pg.inner_text('.outbound'); ok('Outbound excludes PDF text', 'PDF içeriği gönderilmez' in pre)
        await pg.locator('.chip button').first.click(); pre2=await pg.inner_text('.outbound'); ok('Removing case chip updates payload', '"chapter"' not in pre2 and '"chapter"' in pre)
        await pg.fill('textarea[data-draft=chat]','test'); await pg.click('[data-action=send]'); ok('Remote send explains it is off', 'kapalı' in await pg.locator('.msg.bot').last.inner_text())
        await pg.click('[data-action=ctx-reset]'); ok('Removed context can be restored', '"chapter"' in await pg.inner_text('.outbound'))
        await pg.select_option('select[data-action=chat-provider]','local')
        # branch draft from chat
        await pg.click('[data-action=stage-tab][data-v=alt]')
        await pg.fill('textarea[data-draft=chat]','Groves itiraz etmeseydi ne olurdu, olsaydı?'); await pg.click('[data-action=send]')
        await pg.click('[data-action=cb-from-chat]')
        ok('Chat draft fills custom branch form', 'Groves' in await pg.input_value('#cb-change'))
        await pg.click('[data-action=cb-save]'); ok('Custom branch saved as experiment', await st(pg,"s.exps.some(x=>x.kind==='custom')"))
        # toy model reproducible
        await pg.click('details:has-text("Oyuncak model") summary')
        await pg.click('[data-action=toy-run]'); o1=await pg.inner_text('#toy-out'); await pg.click('[data-action=toy-run]'); o2=await pg.inner_text('#toy-out')
        ok('Toy model reproducible with same seed', o1==o2, o1)
        await pg.fill('#toy-seed','7'); await pg.click('[data-action=toy-run]'); o3=await pg.inner_text('#toy-out'); ok('Different seed changes run', o3!=o1)
        # compare two saved experiments
        await pg.click('[data-action=save-exp][data-b=A]')
        boxes=pg.locator('input[data-action=exp-sel]'); await boxes.nth(0).check(); await boxes.nth(1).check()
        ok('Two experiments compared side by side', await pg.locator('.inset .alt-grid .card').count()==2)
        # notes: edit/search/delete/export
        await pg.click('[data-action=view][data-v=notes]')
        await pg.fill('#gn','Genel not: rastlantı ve yol bağımlılığı'); await pg.click('[data-action=save-general-note]')
        await pg.fill('#gn','İkinci not'); await pg.click('[data-action=save-general-note]')
        await pg.fill('input[data-draft=nq]','yol'); ok('Note search filters', await pg.locator('.note').count()==1)
        await pg.fill('input[data-draft=nq]','')
        await pg.locator('[data-action=note-edit]').first.click(); await pg.locator('textarea[data-draft^=edit-]').fill('İkinci not (düzenlendi)'); await pg.click('[data-action=note-save-edit]')
        ok('Note edit saved', 'düzenlendi' in await pg.inner_text('#center'))
        n0=await st(pg,'s.notes.length'); await pg.locator('[data-action=note-del]').first.click(); await pg.locator('[data-action=note-del]').first.click()
        ok('Note delete (two-step)', await st(pg,'s.notes.length')==n0-1)
        async with pg.expect_download() as dl: await pg.click('[data-action=export-notes]')
        d=await dl.value; doc=json.load(open(await d.path(),encoding='utf-8')); ok('Notes JSON export', len(doc['notes'])==n0-1)
        # note into assistant context
        await pg.locator('[data-action=note-ctx]').first.click(); ok('Note added to context chips', await pg.locator('.chip', has_text='Not:').count()==1)
        # concept lab
        await pg.click('[data-action=view][data-v=concepts]')
        for _ in range(30): await pg.click('[data-action=sens-step]')
        txt=await pg.inner_text('#center'); ok('Sensitivity diverges', 'n = 30' in txt)
        await pg.click('[data-action=sens-run]'); await pg.wait_for_timeout(400); await pg.click('[data-action=sens-run]'); r1=await st(pg,'s.concept.sensRun'); ok('Sensitivity run/stop', r1==False)
        await pg.click('[data-action=sens-reset]'); ok('Sensitivity reset', 'n = 0' in await pg.inner_text('#center'))
        ok('Rule shown as MathML', await pg.locator('math').count()==1)
        await pg.click('[data-action=concept-tab][data-v=path]'); await pg.click('[data-action=path-pick][data-v=B]')
        ok('Path: early choice closes options', await pg.locator('[data-action=path-pick]').count()==2)
        await pg.click('[data-action=path-reset]'); ok('Path reset', await pg.locator('[data-action=path-pick]').count()==3)
        await pg.click('[data-action=concept-tab][data-v=hind]'); await pg.fill('#h1','Rejimler ayakta kalır'); await pg.fill('#h2','Küçük protestolar bastırılır')
        await pg.click('[data-action=hind-reveal]'); t=await pg.inner_text('#center')
        ok('Hindsight shows guesses unchanged + outcome + question', 'Rejimler ayakta kalır' in t and 'Ben Ali' in t and 'hangi ipucu' in t)
        await pg.click('[data-action=open-case][data-id=arab-spring-2010]'); ok('Back to related case', await st(pg,"s.caseId==='arab-spring-2010' && s.view==='atlas'"))
        # every playable case renders all three tabs without errors
        ids=await pg.evaluate("window.__atlas.CASES.filter(c=>c.scenes&&c.scenes.length>=2).map(c=>c.id)")
        for cid in ids:
            await pg.evaluate(f"window.__atlas.state.caseId='{cid}'; window.__atlas.state.sceneIdx=0;")
            for tab in ['scene','causes','alt']:
                await pg.evaluate(f"window.__atlas.state.stageTab='{tab}'; window.__atlas.render()")
            n=await pg.evaluate(f"window.__atlas.CASES.find(c=>c.id==='{cid}').scenes.length")
            for i in range(n): await pg.evaluate(f"window.__atlas.state.stageTab='scene'; window.__atlas.state.sceneIdx={i}; window.__atlas.render()")
        ok(f'All {len(ids)} playable cases render scenes/causes/alt', not errs, errs[:2])
        # inventory case + EN everything
        await pg.click('[data-action=lang][data-v=en]'); await pg.evaluate("window.__atlas.state.caseId='whitman-1966'; window.__atlas.render()")
        ok('Inventory record shows pending work in EN', 'Sensitive content' in await pg.inner_text('#center'))
        await pg.click('[data-action=view][data-v=practice]'); ok('Practice UI in EN', 'Book event' in await pg.inner_text('#center'))
        await b.close()
    print(f"\n{sum(R)}/{len(R)} passed")
asyncio.run(main())
