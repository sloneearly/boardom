# Things that go wrong on a real game night, played out with two real phone pages and bots:
#   1. the TV tab is refreshed in the middle of a big game, and must pick the show back up
#   2. a phone drops out in the middle of a first-person game, comes back, and gets the game screen again
#   3. the admin swaps a person for a bot, and back, mid-minigame
#   4. the admin kicks a person mid-minigame
#   5. pause in the middle of a gamepad game: nothing moves, and the clock does not run
#   6. undo and redo on the board
# Each step reports PASS or FAIL. Page errors on any page are a FAIL.
# usage: python3 test/robust.py
import asyncio, time
from playwright.async_api import async_playwright
BASE = __import__('os').environ.get('BASE', 'http://localhost:8080')
SPEED = '0.35'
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

PLAY = """(() => { // keep a phone busy: tap READY, answer questions, push the stick
  const wb = document.getElementById('warm'); if (wb && wb.style.display !== 'none' && wb.className !== 'set') wb.querySelector('button').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
  const m = document.getElementById('main'), cv = m.querySelector('.opscv');
  if (cv) { const r = cv.getBoundingClientRect(); cv.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 5, clientX: r.left + r.width * 0.2, clientY: r.top + r.height * 0.8 })); cv.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 5, clientX: r.left + r.width * 0.2 + 30, clientY: r.top + r.height * 0.8 - 30 })); return 'stick'; }
  const dc = m.querySelector('.dicecv'); if (dc) { dc.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); return 'dice'; }
  const bs = [...m.querySelectorAll('button:not(:disabled)')].filter(b => !b.closest('.heckles') && !b.closest('.shoutrow') && !/Change|BOT|different code/.test(b.textContent));
  if (bs.length) { bs[0].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); return 'tap'; }
  return '';
})()"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1280, 'height': 720})
        errs = []
        tv = await ctx.new_page(); tv.on('pageerror', lambda e: errs.append('TV ' + str(e)))
        st = lambda js: tv.evaluate(f'(() => {{ const s = window.__state(); return {js}; }})()')
        await tv.goto(f'{BASE}/tv/?local=1&speed={SPEED}&fresh=1')
        await tv.wait_for_function('window.__state && window.__state()')
        phones = []
        for i, name in enumerate(['ALPHA', 'BRAVO']):
            ph = await ctx.new_page(); await ph.set_viewport_size({'width': 390, 'height': 800})
            ph.on('pageerror', lambda e, n=name: errs.append(n + ' ' + str(e)))
            await ph.goto(f'{BASE}/?local=1&slot=r{i}')
            await ph.wait_for_selector('input.code'); await ph.fill('input[placeholder="YOUR NAME"]', name); await ph.click('text=JOIN')
            await ph.wait_for_selector('.chars'); await ph.click(f'.char >> nth={i}'); await ph.wait_for_selector('.hats'); await ph.click('.hats .btn >> nth=0')
            phones.append(ph)
        for _ in range(4): await tv.keyboard.press('b')
        await asyncio.sleep(0.5)
        await phones[0].click('text=QUICK')
        pumping = True
        async def pump():
            while pumping:
                for ph in phones:
                    try: await ph.evaluate(PLAY)
                    except Exception: pass
                await asyncio.sleep(0.15)
        pt = asyncio.create_task(pump())
        ok = await until(lambda: st("s.phase === 'board' && s.turn >= 1"), 90)
        check('game starts with 2 phones and 4 bots', bool(ok))

        # 1. TV refresh in the middle of a big game
        await tv.evaluate("window.__admin({cmd:'mgnow', id:'tanks'})")
        ok = await until(lambda: st("s.phase === 'mg' && s.mg && s.mg.id === 'tanks' && !s.mg.lobby"), 90)
        check('tanks reaches real play', bool(ok))
        before = await st("({ turn: s.turn, coins: s.players.map(p => p.coins), code: s.code })")
        await tv.goto(f'{BASE}/tv/?local=1&speed={SPEED}'); await tv.wait_for_function('window.__state && window.__state()') # same page without fresh=1, as a person would reopen it
        ph0 = await st('s.phase')
        check('refreshed TV offers to resume', ph0 == 'resume', ph0)
        await tv.keyboard.press('Enter')
        ok = await until(lambda: st("s.phase !== 'resume' && s.phase !== 'lobby'"), 20)
        after = await st("({ turn: s.turn, code: s.code, n: s.players.length, phase: s.phase })")
        check('resumed game keeps code, turn and seats', bool(ok) and after['code'] == before['code'] and after['turn'] == before['turn'] and after['n'] == 6, str(after))
        ok = await until(lambda: st("s.players.filter(p => !p.bot && p.connected).length === 2"), 30)
        check('both phones reconnect after the refresh', bool(ok))
        ok = await until(lambda: st("s.phase === 'board' || s.phase === 'mg_results'"), 150)
        check('show carries on after the refresh', bool(ok), await st('s.phase'))

        # 2. a phone drops out of Blob Ops and comes back
        await tv.evaluate("window.__admin({cmd:'mgnow', id:'ops'})")
        ok = await until(lambda: st("s.phase === 'mg' && s.mg && s.mg.id === 'ops' && !s.mg.lobby"), 90)
        check('Blob Ops reaches real play', bool(ok))
        await asyncio.sleep(2)
        url = phones[1].url
        await phones[1].close()
        ok = await until(lambda: st("s.players.filter(p => !p.bot && p.connected).length === 1"), 20)
        check('TV notices the phone left', bool(ok))
        await asyncio.sleep(2)
        ph = await ctx.new_page(); await ph.set_viewport_size({'width': 390, 'height': 800}); ph.on('pageerror', lambda e: errs.append('BRAVO2 ' + str(e)))
        await ph.goto(url); phones[1] = ph
        ok = await until(lambda: st("s.players.filter(p => !p.bot && p.connected).length === 2"), 20)
        check('phone rejoins the same seat mid-game', bool(ok))
        ok = await until(lambda: ph.evaluate("!!document.querySelector('.opscv') || (window.__state === undefined && document.body.dataset.screen === 'fp')"), 10)
        scr = await ph.evaluate("document.body.dataset.screen")
        mgnow = await st("s.phase + ':' + (s.mg && s.mg.id)")
        check('rejoined phone is back in the game screen', bool(ok) or not mgnow.startswith('mg:ops'), f'screen={scr} tv={mgnow}')
        ok = await until(lambda: st("s.phase === 'board' || s.phase === 'mg_results'"), 150)
        check('Blob Ops finishes after the rejoin', bool(ok))

        # 3 and 4. admin: hand a person to a bot, back, then kick, all mid-minigame
        await tv.evaluate("window.__admin({cmd:'mgnow', id:'bumper'})")
        ok = await until(lambda: st("s.phase === 'mg' && s.mg && s.mg.id === 'bumper' && !s.mg.lobby"), 90)
        pid = await st("s.players.find(p => p.name === 'BRAVO').id")
        await tv.evaluate(f"window.__admin({{cmd:'bot', pid:'{pid}', on:true}})"); await asyncio.sleep(2)
        isbot = await st(f"s.players.find(p => p.id === '{pid}').bot")
        await tv.evaluate(f"window.__admin({{cmd:'bot', pid:'{pid}', on:false}})"); await asyncio.sleep(2)
        check('admin can hand a seat to a bot mid-minigame', isbot is True)
        pid0 = await st("s.players.find(p => p.name === 'ALPHA').id")
        n0 = await st('s.players.length')
        await tv.evaluate(f"window.__admin({{cmd:'kick', pid:'{pid0}'}})"); await asyncio.sleep(1)
        n1 = await st('s.players.length')
        check('admin kick mid-minigame removes the player', n1 == n0 - 1, f'{n0} -> {n1}')
        ok = await until(lambda: st("s.phase === 'board' || s.phase === 'mg_results'"), 150)
        check('minigame finishes after the kick', bool(ok), await st("s.phase + ':' + (s.mg && s.mg.id)"))

        # 5. pause mid gamepad game
        await tv.evaluate("window.__admin({cmd:'mgnow', id:'derby'})")
        ok = await until(lambda: st("s.phase === 'mg' && s.mg && s.mg.id === 'derby' && !s.mg.lobby && s.mg.data && s.mg.data.left > 0"), 90)
        await asyncio.sleep(1.5)
        await tv.keyboard.press(' '); await asyncio.sleep(0.3)
        a = await st("({ left: s.mg.data.left, pos: JSON.stringify(Object.values(s.mg.data.pl || {}).map(q => [Math.round(q.x), Math.round(q.y)])) })")
        await asyncio.sleep(2.5)
        c = await st("({ left: s.mg.data.left, pos: JSON.stringify(Object.values(s.mg.data.pl || {}).map(q => [Math.round(q.x), Math.round(q.y)])) })")
        await tv.keyboard.press(' ')
        check('pause freezes the clock and the racers', a['left'] == c['left'] and a['pos'] == c['pos'], f"left {a['left']:.0f} -> {c['left']:.0f}")
        ok = await until(lambda: st("s.phase === 'board' || s.phase === 'mg_results'"), 150)
        check('race finishes after the pause', bool(ok))

        # 6. undo and redo on the board
        ok = await until(lambda: st("s.phase === 'board'"), 60)
        t0 = await st('s.turn')
        await tv.evaluate("window.__admin({cmd:'undo'})"); await asyncio.sleep(1)
        await tv.evaluate("window.__admin({cmd:'redo'})"); await asyncio.sleep(1)
        ok = await until(lambda: st("s.phase === 'board' || s.phase === 'mg' || s.phase === 'mg_cut' || s.phase === 'mg_intro'"), 30)
        check('undo then redo leaves a running show', bool(ok), await st('s.phase'))
        await tv.evaluate("window.__admin({cmd:'endgame'})")
        ok = await until(lambda: st("s.phase === 'end'"), 120)
        check('game reaches the end screen', bool(ok))
        # The pump keeps tapping, so the VIP's phone presses PLAY AGAIN as soon as it can. That must not be
        # before the end screen has been up for its hold (5 s of game time). It used to go after 0.1 s.
        t_end = time.time()
        AGAIN = "(() => { const b = [...document.querySelectorAll('#main button')].find(x => x.textContent === 'PLAY AGAIN'); return b ? (b.disabled ? 'grey' : 'live') : ''; })()"
        async def vip_btn():
            for ph in phones:
                try:
                    r = await ph.evaluate(AGAIN)
                    if r: return r
                except Exception: pass
            return ''
        btn = await until(vip_btn, 5, 0.05)
        left = await until(lambda: st("s.phase === 'lobby'"), 20, 0.05)
        held = time.time() - t_end
        check('PLAY AGAIN is greyed out when the end screen appears', btn == 'grey', str(btn))
        check('end screen holds before PLAY AGAIN works', bool(left) and held >= 5 * float(SPEED) * 0.9, f'{held:.2f} s')
        pumping = False; await pt
        check('no page errors', not errs, '; '.join(errs[:5]))
        print('PASSED', sum(1 for _, k in results if k), 'of', len(results))
        await b.close()
asyncio.run(main())
