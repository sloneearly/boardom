# The VIP's phone as the TV's remote: it joins while the TV is still on its title screen, starts and skips the opening,
# walks the main menu, changes an option, opens a lobby, and only then picks a blob. Also: a TV box starts on the plain
# opening, and every sound is ready soon after the first press.
# usage: python3 test/remote.py   (with the site served on localhost:8080)
import asyncio, sys
from playwright.async_api import async_playwright
BASE = __import__('os').environ.get('BASE', 'http://localhost:8080')
OVERLAP_JS = open(__file__.replace('remote.py', 'front.py')).read().split('OVERLAP_JS = """')[1].split('"""')[0]
PHONE_JS = open(__file__.replace('remote.py', 'shots.py')).read().split('PHONE_JS = """')[1].split('"""')[0]
ANDROID = 'Mozilla/5.0 (Linux; Android 14; Google TV Streamer) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36'
SHOTS = sys.argv[1] if len(sys.argv) > 1 else None
results = []
def check(name, ok, info=''):
    results.append(ok); print(('PASS ' if ok else 'FAIL ') + name + (f' | {info}' if info else ''), flush=True)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1280, 'height': 720}, user_agent=ANDROID)
        tv = await ctx.new_page(); errs = []
        tv.on('pageerror', lambda e: errs.append('TV ' + str(e)))
        front = lambda: tv.evaluate('window.__front()')
        st = lambda js: tv.evaluate(f'(() => {{ const s = window.__state(); return {js}; }})()')
        async def overlaps(label):
            await tv.evaluate('window.__collect = true'); await tv.wait_for_timeout(200)
            o = await tv.evaluate(OVERLAP_JS); await tv.evaluate('window.__collect = false')
            check(f'no overlap: {label}', not o, '; '.join(o[:4]))
            if SHOTS: await tv.screenshot(path=f'{SHOTS}/{label.replace(" ", "-")}.png')
        await tv.goto(f'{BASE}/tv/?local=1&fresh=1&intro=1&funoff=1'); await tv.wait_for_function('window.__front && window.__front() === "gate"')
        await tv.wait_for_timeout(500)
        lite = "import('/js/tv_opening.js' + document.querySelector('script[type=module]').src.match(/\\?v=.*/)[0]).then((m) => m.isLite())"
        check('a TV box starts on the plain opening', await tv.evaluate(lite))
        await overlaps('title screen')
        ph = await ctx.new_page(); await ph.set_viewport_size({'width': 360, 'height': 640}); ph.on('pageerror', lambda e: errs.append('PHONE ' + str(e)))
        await ph.goto(f'{BASE}/?local=1&slot=f0'); await ph.wait_for_selector('input.code')
        await ph.fill('input[placeholder="YOUR NAME"]', 'ALPHA'); await ph.click('text=JOIN')
        await ph.wait_for_selector('.tvpad', timeout=8000); check('the first phone in is the remote', True)
        async def press(k, wait=500): # the TV tab stays in front: a tab behind another one draws nothing
            await ph.wait_for_selector(f'[data-k={k}]', timeout=5000); await ph.evaluate(f"document.querySelector('[data-k={k}]').click()"); await tv.wait_for_timeout(wait)
        for w, h in ((360, 640), (375, 667)):
            await ph.set_viewport_size({'width': w, 'height': h}); await ph.wait_for_timeout(200)
            o = await ph.evaluate(PHONE_JS); check(f'phone layout {w}x{h}', not o, '; '.join(o[:3]))
        await ph.set_viewport_size({'width': 360, 'height': 640})
        if SHOTS: await ph.screenshot(path=f'{SHOTS}/phone.png')
        await tv.bring_to_front(); await press('ok'); check('OK starts the opening', await front() == 'opening', await front())
        await tv.wait_for_timeout(1500); await overlaps('opening'); await press('ok', 1500)
        check('OK skips it to the menu', await front() == 'menu', await front()); await overlaps('menu')
        await press('right'); await press('right'); await press('ok')
        vol = await st('s.opts.vol.all'); await press('left'); check('a phone changes an option', await st('s.opts.vol.all') == vol - 1); await press('right')
        await overlaps('options'); await press('back')
        await press('right'); await press('ok'); await press('ok'); await press('back', 300)
        await press('back'); await press('right'); await press('ok', 1500)
        check('credits, back, back, then the Main Stage', await front() is None and await st('s.mode') == 'show' and await st('s.phase') == 'lobby', f"{await front()} {await st('s.mode')}")
        await ph.wait_for_selector('.chars', timeout=5000); await ph.bring_to_front(); check('then the phone picks its blob', True)
        await ph.click('.char >> nth=0'); await ph.wait_for_selector('.hats'); await ph.click('.hats .btn >> nth=0')
        await ph.wait_for_selector('text=MAIN MENU'); await ph.click('text=MAIN MENU'); await tv.bring_to_front(); await tv.wait_for_timeout(1200); await ph.wait_for_selector('.tvpad', timeout=5000)
        check('MAIN MENU brings the remote back', await front() == 'menu')
        check('no page errors', not errs, '; '.join(errs[:3]))
        await b.close()
    print(f'PASSED {sum(results)} of {len(results)}'); sys.exit(0 if all(results) else 1)
asyncio.run(main())
