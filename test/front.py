# The opening and the main menu. Checks the front plays on a fresh TV, skips on a refreshed one, that every place on
# the menu leads where it says, that free play runs a game and comes back to the list, and that no text overlaps.
# usage: python3 test/front.py   (with the site served on localhost:8080)
import asyncio, sys
from playwright.async_api import async_playwright
BASE = __import__('os').environ.get('BASE', 'http://localhost:8080')
OVERLAP_JS = """(() => {
  const bs = window.__boxes || [], out = [];
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
    const a = bs[i], b = bs[j];
    if (a.kind === 'gfx' && b.kind === 'gfx') continue;
    const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
    if (ox > 2 && oy > 2) out.push(`"${a.label}" x "${b.label}"`);
  }
  for (const a of bs) if (a.kind === 'text' && (a.x0 < 2 || a.y0 < 0 || a.x1 > 1278 || a.y1 > 720)) out.push(`offscreen "${a.label}"`);
  return out;
})()"""
# the same phone check as shots.py: nothing off the side, nothing cut off, nothing on top of anything, no scrolling
PHONE_JS = open(__file__.replace('front.py', 'shots.py')).read().split('PHONE_JS = """')[1].split('"""')[0]
results = []
def check(name, ok, info=''):
    results.append(ok); print(('PASS ' if ok else 'FAIL ') + name + (f' | {info}' if info else ''))

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1280, 'height': 720})
        tv = await ctx.new_page(); errs = []
        tv.on('pageerror', lambda e: errs.append('TV ' + str(e)))
        front = lambda: tv.evaluate('window.__front()')
        st = lambda js: tv.evaluate(f'(() => {{ const s = window.__state(); return {js}; }})()')
        async def overlaps(label):
            await tv.evaluate('window.__collect = true'); await tv.wait_for_timeout(150)
            o = await tv.evaluate(OVERLAP_JS); await tv.evaluate('window.__collect = false')
            check(f'no overlap: {label}', not o, '; '.join(o[:4]))

        await tv.goto(f'{BASE}/tv/?local=1&fresh=1&intro=1'); await tv.wait_for_function('typeof window.__front === "function"')
        await tv.wait_for_timeout(500)
        check('fresh TV starts on the power button', await front() == 'gate', await front())
        await overlaps('power button')
        await tv.keyboard.press('x'); await tv.wait_for_timeout(300)
        check('any button starts the opening', await front() == 'opening', await front())
        await tv.keyboard.press('q'); await tv.wait_for_timeout(200)
        check('an early press does not skip it', await front() == 'opening')
        # the opening itself: every blob is in it, every shot draws, and it ends on the menu by itself
        cast = await tv.evaluate('window.__frontCast()'); chars = await st('s.characters.map((c) => c.id)')
        check('every blob is in the opening', sorted(cast) == sorted(chars), f'missing: {sorted(set(chars) - set(cast))}')
        T = await tv.evaluate('window.__frontT()'); shots = [k for k in T if k not in ('end', 'sly')]
        for name in shots:
            for off in (0.15, 0.6 * (min(v for v in T.values() if v > T[name]) - T[name])):
                await tv.evaluate(f'window.__frontAge({T[name] + off})'); await tv.wait_for_timeout(120)
        check(f'all {len(shots)} shots of the opening draw', not errs and await front() == 'opening', '; '.join(errs[:3]))
        await tv.evaluate(f'window.__frontAge({T["end"] - 0.3})'); await tv.wait_for_timeout(900)
        check('the opening ends on the menu by itself', await front() == 'menu', await front())
        # and again from Extras, to check the skip
        await tv.keyboard.press('ArrowLeft'); await tv.keyboard.press('Enter'); await tv.wait_for_timeout(300); await tv.keyboard.press('ArrowDown'); await tv.keyboard.press('Enter'); await tv.wait_for_timeout(300)
        check('extras plays the opening', await front() == 'opening', await front())
        await tv.wait_for_timeout(1500); await tv.mouse.click(400, 300); await tv.wait_for_timeout(1500)
        check('a click skips the opening to the menu', await front() == 'menu', await front())
        await tv.keyboard.press('ArrowRight'); await tv.wait_for_timeout(300) # back on the Main Stage for the walk along the street
        for i in range(4):
            await overlaps(f'menu place {i + 1}')
            await tv.keyboard.press('ArrowRight'); await tv.wait_for_timeout(1300)
        await tv.keyboard.press('ArrowRight'); await tv.keyboard.press('ArrowRight'); await tv.keyboard.press('Enter'); await tv.wait_for_timeout(300)
        await overlaps('options')
        vol0 = await st('s.opts.vol.all')
        await tv.keyboard.press('ArrowLeft'); await tv.wait_for_timeout(100)
        check('options: the first row is the volume', await st('s.opts.vol.all') == vol0 - 1, f"{vol0} -> {await st('s.opts.vol.all')}")
        await tv.keyboard.press('ArrowRight')
        calm0 = await st('s.opts.calm')
        for _ in range(4): await tv.keyboard.press('ArrowDown') # past VOLUME, MUSIC, EFFECTS and VOICES
        await tv.keyboard.press('ArrowRight'); await tv.wait_for_timeout(100)
        check('options change a setting', await st('s.opts.calm') != calm0)
        await tv.keyboard.press('ArrowRight'); await tv.keyboard.press('Escape'); await tv.keyboard.press('ArrowRight'); await tv.keyboard.press('Enter'); await tv.wait_for_timeout(300)
        await overlaps('extras')
        await tv.keyboard.press('Enter'); await tv.wait_for_timeout(300)
        await tv.keyboard.press('Escape'); await tv.wait_for_timeout(200)
        check('credits open and close from extras', await front() == 'menu')
        await tv.keyboard.press('ArrowDown'); await tv.keyboard.press('Enter'); await tv.wait_for_timeout(400)
        check('extras can play the opening again', await front() == 'opening', await front())
        await tv.wait_for_timeout(900); await tv.keyboard.press('Enter'); await tv.wait_for_timeout(1000)
        # MINIGAMES
        await tv.keyboard.press('ArrowRight'); await tv.keyboard.press('ArrowRight'); await tv.keyboard.press('Enter'); await tv.wait_for_timeout(1500) # Extras, round to the Rehearsal Hall
        check('Rehearsal Hall opens a free play lobby', await front() is None and await st('s.phase') == 'lobby' and await st('s.mode') == 'free', f"{await front()} {await st('s.mode')}")
        await overlaps('free play lobby')
        ph = await ctx.new_page(); await ph.set_viewport_size({'width': 375, 'height': 667})
        ph.on('pageerror', lambda e: errs.append('PHONE ' + str(e)))
        await ph.goto(f'{BASE}/?local=1&slot=f0')
        await ph.wait_for_selector('input.code'); await ph.fill('input[placeholder="YOUR NAME"]', 'ALPHA'); await ph.click('text=JOIN')
        await ph.wait_for_selector('.chars'); await ph.click('.char >> nth=0'); await ph.wait_for_selector('.hats'); await ph.click('.hats .btn >> nth=0')
        await tv.keyboard.press('b'); await tv.wait_for_timeout(600)
        o = await ph.evaluate(PHONE_JS); check('phone layout: VIP in free play', not o, '; '.join(o[:3]))
        await ph.click('text=PICK A MINIGAME'); await tv.wait_for_timeout(800)
        o = await ph.evaluate(PHONE_JS); check('phone layout: the remote', not o, '; '.join(o[:3]))
        check('VIP phone opens the list', await st('s.phase') == 'free')
        await overlaps('free play list')
        await ph.click('.flist .btn >> nth=2'); await tv.wait_for_timeout(300) # the remote lists every game: a tap picks one (playtest 3)
        check('phone remote moves the list', await st('s.freeSel') == 2, await st('s.freeSel'))
        await tv.keyboard.press('ArrowUp'); await tv.wait_for_timeout(200)
        check('TV keys move the list too', await st('s.freeSel') == 1)
        await tv.goto(f'{BASE}/tv/?local=1&speed=0.15'); await tv.wait_for_function('typeof window.__front === "function"')
        await tv.wait_for_timeout(1500)
        check('a TV refreshed with people in the lobby skips the opening', await front() is None and await st('s.phase') == 'lobby', f"{await front()} {await st('s.phase')}")
        check('free play survives the refresh', await st('s.mode') == 'free')
        await ph.wait_for_selector('text=PICK A MINIGAME', timeout=15000); await ph.click('text=PICK A MINIGAME'); await tv.wait_for_timeout(500)
        await ph.click('text=PLAY IT')
        back = False
        for _ in range(120):
            await asyncio.sleep(1)
            if await st('s.phase') == 'free' and not await st('s.arcade'): back = True; break
        check('a free play game runs and comes back to the list', back, await st('s.phase'))
        check('stand-in bots leave after the game', await st('s.players.length') == 2, await st('s.players.length'))
        await ph.click('.row3 >> text=LOBBY'); await tv.wait_for_timeout(400)
        check('phone goes back to the lobby', await st('s.phase') == 'lobby')
        await tv.keyboard.press('Escape'); await tv.wait_for_timeout(1300)
        check('ESC in the lobby goes back to the menu', await front() == 'menu')
        check('the room stays open behind the menu', await st('s.players.length') == 2)
        await tv.keyboard.press('ArrowLeft'); await tv.keyboard.press('Enter'); await tv.wait_for_timeout(1300)
        check('Main Stage opens a show lobby', await front() is None and await st('s.mode') == 'show', await st('s.mode'))
        await ph.wait_for_selector('text=QUICK', timeout=8000); await ph.click('text=QUICK'); await tv.wait_for_timeout(2500)
        await tv.goto(f'{BASE}/tv/?local=1&speed=0.15&intro=1'); await tv.wait_for_function('typeof window.__front === "function"'); await tv.wait_for_timeout(800)
        check('a TV refreshed mid-show resumes with no opening', await front() is None and await st('s.phase') in ('resume', 'board', 'intro', 'roll'), f"{await front()} {await st('s.phase')}")
        check('no page errors', not errs, '; '.join(errs[:3]))
        await b.close()
    print(f'PASSED {sum(results)} of {len(results)}')
    sys.exit(0 if all(results) else 1)
asyncio.run(main())
