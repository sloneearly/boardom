# End-to-end over real WebRTC (PeerJS) against a local PeerServer: join by code, play, phone refresh,
# TV refresh with resume, admin page with PIN, seat reclaim by name.
import asyncio, sys, time, os
from playwright.async_api import async_playwright
import os as _os
BASE = __import__('os').environ.get('BASE', 'http://localhost:8080'); PS = _os.environ.get('QS', 'ps=127.0.0.1:9000&mq=ws://127.0.0.1:8888,ws://127.0.0.1:8889')
OUT = '/tmp/peer'; os.makedirs(OUT, exist_ok=True)
ok = []
def check(name, cond):
    ok.append((name, bool(cond))); print(('PASS ' if cond else 'FAIL ') + name, flush=True)
async def wait_for(fn, timeout=20, step=0.2):
    t0 = time.time()
    while time.time() - t0 < timeout:
        v = await fn()
        if v: return v
        await asyncio.sleep(step)
    return None
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        tvc = await b.new_context(viewport={'width': 1280, 'height': 720})
        tv = await tvc.new_page(); errs = []
        tv.on('pageerror', lambda e: errs.append('TV ' + str(e)))
        await tv.goto(f'{BASE}/tv/?{PS}&speed=0.5&fresh=1')
        st = lambda: tv.evaluate('window.__state && window.__state()')
        s = await wait_for(lambda: tv.evaluate("window.__state && window.__state() && window.__state().net === 'open' && window.__state()"))
        check('TV opened a room on the signaling server', s)
        code, pin = s['code'], s['pin']; print('code', code, 'pin', pin)
        check('room code is 4 letters', len(code) == 4 and code.isalpha())
        # two phones in separate browser contexts (separate storage, like real phones)
        phs = []
        for i, name in enumerate(['SLONE', 'ERIC']):
            c = await b.new_context(viewport={'width': 390, 'height': 800}, is_mobile=True, has_touch=True)
            ph = await c.new_page(); ph.on('pageerror', lambda e: errs.append('PH ' + str(e)))
            await ph.goto(f'{BASE}/?{PS}')
            await ph.fill('input.code', code.lower()); await ph.fill('input[placeholder="YOUR NAME"]', name); await ph.click('text=JOIN')
            got = await wait_for(lambda: ph.evaluate("!!document.querySelector('.chars')"))
            check(f'{name} joined with the code and sees character select', got)
            await ph.click(f'.char >> nth={i}'); await ph.wait_for_selector('.hats'); await ph.click(f'.hats .btn >> nth={i + 1}')
            phs.append((c, ph, name))
        # wrong code
        c3 = await b.new_context(viewport={'width': 390, 'height': 800}); bad = await c3.new_page()
        await bad.goto(f'{BASE}/?{PS}'); await bad.fill('input.code', 'ZZZZ'); await bad.fill('input[placeholder="YOUR NAME"]', 'NOPE'); await bad.click('text=JOIN')
        got = await wait_for(lambda: bad.evaluate("document.body.innerText.includes(\"Can't find room\")"), 25)
        check('wrong code shows a clear error', got); await bad.screenshot(path=f'{OUT}/wrong_code.png'); await c3.close()
        s = await st(); check('TV shows 2 connected players', len(s['players']) == 2 and all(p['connected'] for p in s['players']))
        await tv.keyboard.press('b'); await tv.keyboard.press('b')
        # the TV is still on its opening, so the VIP phone offers the menu's places first (playtest 3)
        if await phs[0][1].locator('text=START A SHOW').count(): await phs[0][1].click('text=START A SHOW')
        await phs[0][1].click('button:has-text("QUICK")')
        s = await wait_for(lambda: tv.evaluate("['intro', 'board'].includes(window.__state().phase) && window.__state()"), 40)
        check('game started and reached the board', s)
        async def tap_roll(ph):
            return await ph.evaluate("(() => { const b = document.querySelector('#main .dicecv'); if (b && !b.dataset.t) { b.dataset.t = 1; b.dispatchEvent(new PointerEvent('pointerdown', {bubbles:true, cancelable:true})); return true; } return false; })()")
        # play a little
        t0 = time.time(); rolled = 0
        while time.time() - t0 < 70 and rolled < 1:
            for c, ph, n in phs:
                if await tap_roll(ph): rolled += 1
            await asyncio.sleep(0.3)
        check('phones can roll over WebRTC', rolled >= 1)
        # phone refresh: should rejoin by itself
        await phs[1][1].reload()
        got = await wait_for(lambda: phs[1][1].evaluate("document.getElementById('hdr').style.display === 'flex'"), 20)
        s = await st(); eric = [p for p in s['players'] if p['name'] == 'ERIC'][0]
        check('phone refresh rejoins the same seat automatically', got and eric['connected'] and len(s['players']) == 4)
        # admin
        ac = await b.new_context(viewport={'width': 390, 'height': 800}); ad = await ac.new_page(); ad.on('pageerror', lambda e: errs.append('ADMIN ' + str(e)))
        await ad.goto(f'{BASE}/admin/?{PS}'); await ad.screenshot(path=f'{OUT}/admin_login.png')
        await ad.fill('#code', code); await ad.fill('#pin', '0000'); await ad.click('#go')
        got = await wait_for(lambda: ad.evaluate("document.getElementById('err').textContent.includes('Wrong PIN')"), 20)
        check('admin rejects a wrong PIN', got)
        await ad.fill('#pin', pin); await ad.click('#go')
        got = await wait_for(lambda: ad.evaluate("document.getElementById('panel').style.display === 'block' && document.querySelectorAll('.player').length === 4"), 20)
        check('admin connects with the right PIN and lists players', got)
        await ad.screenshot(path=f'{OUT}/admin_phone.png', full_page=True)
        over = await ad.evaluate("(() => { const out = []; for (const e of document.querySelectorAll('button, input, select, .tag, .field')) { const r = e.getBoundingClientRect(); if (r.right > innerWidth + 0.5 || r.left < -0.5) out.push(e.textContent.slice(0, 20) || e.tagName); } return out; })()")
        check('admin page fits a phone screen (nothing off the side)', not over); print('   ', over[:6])
        # edit coins for SLONE via the stepper
        await ad.evaluate("(() => { const row = [...document.querySelectorAll('.player')].find(r => r.querySelector('input[type=text]').value === 'SLONE'); const inp = row.querySelector('input[type=number]'); inp.value = 77; inp.dispatchEvent(new Event('change')); })()")
        got = await wait_for(lambda: tv.evaluate("window.__state().players.find(p => p.name === 'SLONE').coins === 77"), 8)
        check('admin can set coins', got)
        await ad.click('button:has-text("PAUSE")'); got = await wait_for(lambda: tv.evaluate('window.__state().paused'), 8); check('admin can pause', got)
        got = await wait_for(lambda: phs[0][1].evaluate("document.getElementById('paused').style.display === 'flex'"), 8); check('phones show PAUSED', got)
        await ad.click('button:has-text("RESUME")'); got = await wait_for(lambda: tv.evaluate('!window.__state().paused'), 8); check('admin can resume', got)
        # move player + replace with bot (paused, so nobody walks while we check)
        await ad.click('button:has-text("PAUSE")'); await wait_for(lambda: tv.evaluate('window.__state().paused'), 8)
        await ad.evaluate("(() => { const row = [...document.querySelectorAll('.player')].find(r => r.querySelector('input[type=text]').value === 'ERIC'); const inp = row.querySelector('select[data-field=pos]'); inp.value = 'r20'; inp.dispatchEvent(new Event('change')); [...row.querySelectorAll('button')].find(b => /Replace with bot/.test(b.textContent)).click(); })()")
        got = await wait_for(lambda: tv.evaluate("(() => { const e = window.__state().players.find(p => p.name === 'ERIC'); return e.pos === 'r20' && e.bot; })()"), 8)
        check('admin can move a player and hand the seat to a bot', got)
        await ad.click('button:has-text("RESUME")'); await wait_for(lambda: tv.evaluate('!window.__state().paused'), 8)
        # TV refresh mid-game: resume
        before = await st()
        await tv.goto(f'{BASE}/tv/?{PS}&speed=0.5')
        s = await wait_for(lambda: tv.evaluate("window.__state && window.__state() && window.__state().phase === 'resume' && window.__state()"), 15)
        check('TV refresh shows the resume prompt with the same code', s and s['code'] == code)
        await tv.screenshot(path=f'{OUT}/resume.png')
        await tv.keyboard.press('Enter')
        s = await wait_for(lambda: tv.evaluate("(() => { const s = window.__state(); return s.phase !== 'resume' && s.players.find(p => p.name === 'SLONE').connected && s; })()"), 45)
        check('game resumes and the phone reconnects by itself', s)
        if s:
            sl = [p for p in s['players'] if p['name'] == 'SLONE'][0]
            print('   coins', sl['coins'], 'turn', s['turn'], before['turn']); check('coins and turn survived the refresh', sl['coins'] >= 60 and s['turn'] == before['turn'] and len(s['players']) == 4)
        # seat reclaim by name from a brand new phone (ERIC is a bot seat now)
        c4 = await b.new_context(viewport={'width': 390, 'height': 800}); np_ = await c4.new_page()
        await np_.goto(f'{BASE}/?{PS}'); await np_.fill('input.code', code); await np_.fill('input[placeholder="YOUR NAME"]', 'eric'); await np_.click('text=JOIN')
        got = await wait_for(lambda: tv.evaluate("(() => { const e = window.__state().players.find(p => p.name === 'ERIC'); return e.connected && !e.bot; })()"), 25)
        check('a new phone can take a seat back by typing the same name', got)
        c5 = await b.new_context(viewport={'width': 390, 'height': 800}); st_ = await c5.new_page()
        await st_.goto(f'{BASE}/?{PS}'); await st_.fill('input.code', code); await st_.fill('input[placeholder="YOUR NAME"]', 'STRANGER'); await st_.click('text=JOIN')
        got = await wait_for(lambda: st_.evaluate("document.body.innerText.includes('middle of a game')"), 25)
        check('a stranger mid-game gets the "game in progress" screen', got); await st_.screenshot(path=f'{OUT}/in_progress.png')
        # undo + end game from admin (admin reconnects after TV refresh on its own)
        got = await wait_for(lambda: ad.evaluate("document.querySelectorAll('.player').length === 4 && !document.getElementById('conn').textContent"), 30)
        check('admin page reconnects after the TV refresh', got)
        await ad.click('button:has-text("End game now")'); await asyncio.sleep(0.8); await ad.click('button:has-text("End game now")')
        s = await wait_for(lambda: tv.evaluate("['awards','end'].includes(window.__state().phase)"), 15)
        check('admin can end the game', s)
        ad2 = await ac.new_page(); await ad2.set_viewport_size({'width': 1100, 'height': 800}); await ad2.goto(f'{BASE}/admin/?{PS}')
        await wait_for(lambda: ad2.evaluate("document.querySelectorAll('.player').length === 4"), 20); await ad2.screenshot(path=f'{OUT}/admin_desktop.png', full_page=True)
        print('ERRORS', errs[:6])
        print('SUMMARY', sum(1 for _, v in ok if v), '/', len(ok))
        await b.close()
asyncio.run(main())
