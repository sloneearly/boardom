# Checks the fixes from AI playtest 1 (claude/boardom-playtest-1.md) on real TV and phone pages, local channel.
#   lobby: the VIP is told who is still picking a blob, can start anyway, and the show picks for them (P8)
#   board: waiting phones say YOUR TURN / NOT YOUR TURN and who is up (P1)
#   the bet slip has blob faces and says what illegal costs (P26, P35)
#   the Back Room closes itself when the die arrives (P12)
#   NOW IT COUNTS and the countdown sit over the controls instead of replacing them (P11)
#   Inebriated Steering: a wrecked driver gets heckle buttons, the TV says WRECKED (P14, P16)
#   credits close from the top, the outfit screen says how to finish (P19, P24)
# Writes pictures to /tmp/pt1/. usage: python3 test/playtest1.py   (needs a server on :8080)
import asyncio, os, time
from playwright.async_api import async_playwright
BASE = __import__('os').environ.get('BASE', 'http://localhost:8080')
SPEED = '0.5'
OUT = '/tmp/pt1'
os.makedirs(OUT, exist_ok=True)
results = []
def check(name, ok, info=''):
    results.append((name, ok)); print(('PASS ' if ok else 'FAIL ') + name + (' | ' + info if info else ''), flush=True)

async def until(fn, timeout=40, step=0.2):
    t0 = time.time()
    while time.time() - t0 < timeout:
        try:
            v = await fn()
            if v: return v
        except Exception: pass
        await asyncio.sleep(step)
    return None

TAP = "(el) => el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))"
# answer whatever the phone asks, but never open the Back Room or bet
PLAY = """(() => {
  const wb = document.getElementById('warm'); if (wb && wb.style.display !== 'none' && wb.className !== 'set') wb.querySelector('button').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
  const m = document.getElementById('main');
  const dc = m.querySelector('.dicecv'); if (dc) { dc.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); return 'dice'; }
  if (document.body.dataset.screen === 'bet') { const nb = [...m.querySelectorAll('button')].find(b => b.textContent === 'No bet'); if (nb) nb.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); return 'nobet'; }
  if (document.getElementById('deals').style.display === 'flex') return 'deals';
  const bs = [...m.querySelectorAll('button:not(:disabled)')].filter(b => !b.closest('.heckles') && !b.closest('.shoutrow') && !/Change|BOT|different code|who made/.test(b.textContent));
  if (bs.length) { bs[bs.length > 1 && /Keep walking/.test(bs[bs.length - 1].textContent) ? bs.length - 1 : 0].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); return 'tap'; }
  return '';
})()"""

async def steering(b):
    """Inebriated Steering from the lobby with two phones: wreck one on purpose (P14, P15, P16)."""
    ctx = await b.new_context(viewport={'width': 1280, 'height': 720})
    errs = []
    tv = await ctx.new_page(); tv.on('pageerror', lambda e: errs.append('TV ' + str(e)))
    await tv.goto(f'{BASE}/tv/?local=1&speed={SPEED}&fresh=1'); await tv.wait_for_function('window.__state && window.__state()')
    phones = []
    for i, name in enumerate(['ALPHA', 'BRAVO']):
        ph = await ctx.new_page(); await ph.set_viewport_size({'width': 390, 'height': 800}); ph.on('pageerror', lambda e, n=name: errs.append(n + ' ' + str(e)))
        await ph.goto(f'{BASE}/?local=1&bench=1&slot=s{i}')
        await ph.add_style_tag(content='*, *::before, *::after { animation-duration: 0s !important; animation-delay: 0s !important; transition: none !important; }')
        await ph.wait_for_selector('input.code'); await ph.fill('input[placeholder="YOUR NAME"]', name); await ph.click('text=JOIN')
        await ph.wait_for_selector('.chars'); await ph.click(f'.char >> nth={i}'); await ph.wait_for_selector('.hats'); await ph.click('.hats .btn >> nth=0')
        phones.append(ph)
    A = phones[0]
    await tv.wait_for_function("window.__state().players.filter(p => ['ALPHA', 'BRAVO'].includes(p.name)).length === 2")
    pid = await tv.evaluate("window.__state().players.find(p => p.name === 'ALPHA').id")
    ids = await tv.evaluate("window.__state().players.map(p => p.id)")
    await tv.evaluate(f"window.__admin({{cmd:'arcade', id:'steer', pids:{ids}, bots:0}})")
    AIM = """(() => { const c = document.querySelector('.steercv'); const p = window.__probe && window.__probe(); if (!c || !p || p.kind !== 'steer') return null;
      const o = p.ahead[0]; const want = o ? o.x : p.x; const r = c.getBoundingClientRect(); const fx = Math.max(0.02, Math.min(0.98, 0.5 + (want - p.x) * 1.2));
      c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 3, clientX: r.left + r.width * fx, clientY: r.top + r.height * 0.6 })); return p.lives; })()"""
    READY = "(() => { const g = [...document.querySelectorAll('#main button')].find((b) => b.textContent === 'GOT IT'); if (g) g.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); const wb = document.getElementById('warm'); if (wb && wb.style.display !== 'none' && wb.className !== 'set') wb.querySelector('button').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); })()"
    live = lambda: tv.evaluate(f"(() => {{ const s = window.__state(); return s.mg && s.mg.data && s.mg.data.lives ? s.mg.data.lives['{pid}'] : null; }})()")
    t0 = time.time(); shot = False; hk = 0; tvl = None
    while time.time() - t0 < 130:
        for ph in phones: await ph.evaluate(READY)
        if await live() is not None:
            if not shot: await asyncio.sleep(0.8); await A.screenshot(path=f'{OUT}/steer-wheel.png'); shot = True
            await A.evaluate(AIM)
            hk = await A.evaluate("document.querySelectorAll('#main .heckles button').length")
            tvl = await live()
            if hk and tvl == 0: break
        await asyncio.sleep(0.2)
    await asyncio.sleep(1.6)
    check('a wrecked driver gets heckle buttons', bool(await A.evaluate("document.querySelectorAll('#main .heckles button').length")))
    check('the TV counts the wreck', tvl == 0, str(tvl))
    await A.screenshot(path=f'{OUT}/steer-wrecked-phone.png'); await tv.screenshot(path=f'{OUT}/steer-wrecked-tv.png')
    check('no page errors in the drive', not errs, '; '.join(errs[:5]))
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        await steering(b)
        ctx = await b.new_context(viewport={'width': 1280, 'height': 720})
        errs = []
        tv = await ctx.new_page(); tv.on('pageerror', lambda e: errs.append('TV ' + str(e)))
        st = lambda js: tv.evaluate(f'(() => {{ const s = window.__state(); return {js}; }})()')
        await tv.goto(f'{BASE}/tv/?local=1&speed={SPEED}&fresh=1')
        await tv.wait_for_function('window.__state && window.__state()')

        phones = []
        for i, name in enumerate(['ALPHA', 'BRAVO', 'CHARLIE']):
            ph = await ctx.new_page(); await ph.set_viewport_size({'width': 390, 'height': 800})
            ph.on('pageerror', lambda e, n=name: errs.append(n + ' ' + str(e)))
            await ph.goto(f'{BASE}/?local=1&bench=1&slot=p{i}')
            await ph.add_style_tag(content='*, *::before, *::after { animation-duration: 0s !important; animation-delay: 0s !important; transition: none !important; }') # still pictures: no slide-in caught halfway
            await ph.wait_for_selector('input.code'); await ph.fill('input[placeholder="YOUR NAME"]', name); await ph.click('text=JOIN')
            await ph.wait_for_selector('.chars')
            if i < 2:
                await ph.click(f'.char >> nth={i}'); await ph.wait_for_selector('.hats')
                if i == 0:
                    t = await ph.evaluate("document.querySelector('#main p.small') && document.querySelector('#main p.small').textContent")
                    check('outfit screen says how to finish', t == 'Tap one to finish.', str(t))
                await ph.click('.hats .btn >> nth=0')
            phones.append(ph)
        A, Bp, Cp = phones
        await asyncio.sleep(0.6)
        vip = await A.evaluate("document.getElementById('main').innerText")
        check('VIP is told who is still picking', 'CHARLIE' in vip, vip.replace('\n', ' / ')[:160])
        quick = A.locator('text=QUICK')
        check('VIP can start before everyone picked', await quick.is_enabled())
        await A.screenshot(path=f'{OUT}/lobby-vip.png')
        # credits: CLOSE sits at the top (P19)
        await Bp.evaluate(f"({TAP})([...document.querySelectorAll('#main button')].find(b => /who made/.test(b.textContent)))")
        first = await Bp.evaluate("(() => { const b = document.querySelector('#credits button'); const r = b.getBoundingClientRect(); return [b.textContent, r.top]; })()")
        check('credits: CLOSE is the first thing on the page', first[0] == 'CLOSE' and first[1] < 120, str(first))
        await Bp.evaluate(f"({TAP})(document.querySelector('#credits button'))")
        check('credits close from the top', await Bp.evaluate("document.getElementById('credits').style.display === 'none'"))

        await tv.keyboard.press('b'); await asyncio.sleep(0.3)
        await A.click('text=QUICK')
        ok = await until(lambda: st("s.phase !== 'lobby'"), 10)
        chars = await st("s.players.map(p => [p.name, p.char])")
        check('the show picked a blob for CHARLIE', ok and all(c for _, c in chars), str(chars))

        # pump the phones; watch for the things we want to see
        seen = {'status': None, 'notyour': None, 'next': None, 'bet': None, 'betface': None, 'closed': None, 'hold': None, 'dicecheck': False}
        pumping = True
        async def pump(ph, i):
            while pumping:
                try:
                    scr = await ph.evaluate("document.body.dataset.screen")
                    stt = await ph.evaluate("(() => { const s = document.querySelector('#main .status'); return s ? s.innerText.replace(/\\n/g, ' | ') : ''; })()")
                    if stt and not seen['status']: seen['status'] = stt; await asyncio.sleep(0.9); await ph.screenshot(path=f'{OUT}/status-{i}.png')
                    if 'NOT YOUR TURN' in stt and not seen['notyour']: seen['notyour'] = stt
                    if 'You are next' in stt and not seen['next']:
                        seen['next'] = stt
                        # open the Back Room right before this phone's turn: the die must close it
                        if not seen['dicecheck']:
                            seen['dicecheck'] = i
                            await ph.evaluate(f"({TAP})(document.getElementById('dealsBtn'))")
                    if scr == 'bet' and not seen['bet']:
                        seen['bet'] = await ph.evaluate("document.getElementById('main').innerText")
                        seen['betface'] = await ph.evaluate("document.querySelectorAll('#main canvas.face').length")
                        await asyncio.sleep(0.9); await ph.screenshot(path=f'{OUT}/bet-{i}.png')
                    if seen['dicecheck'] is i and scr in ('dice', 'turn') and seen['closed'] is None:
                        seen['closed'] = await ph.evaluate("document.getElementById('deals').style.display !== 'flex'")
                        await asyncio.sleep(0.9); await ph.screenshot(path=f'{OUT}/dice-after-deals-{i}.png')
                    hold = await ph.evaluate("(() => { const h = document.getElementById('hold'); return h && h.style.display === 'flex' ? h.textContent + ' over ' + document.body.dataset.screen : ''; })()")
                    if hold and not seen['hold']: seen['hold'] = hold; await asyncio.sleep(0.9); await ph.screenshot(path=f'{OUT}/hold-{i}.png')
                    if not (seen['dicecheck'] is i and seen['closed'] is None and await ph.evaluate("document.getElementById('deals').style.display === 'flex'")):
                        await ph.evaluate(PLAY)
                except Exception: pass
                await asyncio.sleep(0.35)
        tasks = [asyncio.create_task(pump(ph, i)) for i, ph in enumerate(phones)]
        await until(lambda: st("s.phase === 'mg_intro' || s.phase === 'mg'"), 200, 0.5)
        await until(lambda: asyncio.sleep(0, seen['hold']), 120, 0.5)
        await until(lambda: asyncio.sleep(0, seen['closed'] is not None), 150, 0.5)
        pumping = False
        for t in tasks: t.cancel()
        check('waiting phones show a status line', bool(seen['status']), str(seen['status']))
        check('NOT YOUR TURN names who is up', bool(seen['notyour']) and ' is up' in (seen['notyour'] or ''), str(seen['notyour']))
        check('"You are next." shows', bool(seen['next']), str(seen['next']))
        check('bet slip shows blob faces', (seen['betface'] or 0) >= 3, str(seen['betface']))
        check('bet slip says what illegal costs', 'Security can take it' in (seen['bet'] or ''), (seen['bet'] or '')[:200].replace('\n', ' / '))
        check('the die closes the Back Room', seen['closed'] is True, str(seen['closed']))
        check('NOW IT COUNTS sits over the controls', bool(seen['hold']) and 'big' not in seen['hold'], str(seen['hold']))
        await tv.screenshot(path=f'{OUT}/tv-board.png')

        check('no page errors', not errs, '; '.join(errs[:5]))
        await b.close()
    print(f"{sum(ok for _, ok in results)} of {len(results)} passed")

asyncio.run(main())
