# Checks the fixes from the first human playtest (claude/boardom-human-playtest-1.md), local channel.
#   the free play card for a gamepad game has no stray finger on the description
#   the MINIGAME! banner from free play crosses the whole screen, like FINISH!
#   in Kitchen Flood, holding the stick up does not jump; the button does
# Writes pictures to /tmp/andrea/. usage: python3 test/andrea.py   (needs a server on :8080)
import asyncio, os
from playwright.async_api import async_playwright
BASE = __import__('os').environ.get('BASE', 'http://localhost:8080')
OUT = '/tmp/andrea'
os.makedirs(OUT, exist_ok=True)
results = []
def check(name, ok, info=''):
    results.append(bool(ok)); print(('PASS ' if ok else 'FAIL ') + name + (' | ' + str(info) if info != '' else ''), flush=True)

GAME = """(async () => { const v = new URL(document.querySelector('script[type=module]').src).search; const G = await import('/js/game.js' + v); return G.freeList().map((m) => m.id); })()"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1280, 'height': 720})
        tv = await ctx.new_page(); errs = []
        tv.on('pageerror', lambda e: errs.append('TV ' + str(e)))
        st = lambda js: tv.evaluate(f'(() => {{ const s = window.__state(); return {js}; }})()')
        await tv.goto(f'{BASE}/tv/?local=1&fresh=1&intro=1&funoff=1'); await tv.wait_for_function('typeof window.__front === "function"')
        await tv.wait_for_timeout(500); await tv.keyboard.press('x'); await tv.wait_for_timeout(1800); await tv.mouse.click(400, 300); await tv.wait_for_timeout(1500)
        await tv.keyboard.press('ArrowRight'); await tv.wait_for_timeout(1300); await tv.keyboard.press('Enter'); await tv.wait_for_timeout(1500)
        check('Rehearsal Hall lobby', await st('s.mode') == 'free', await st('s.mode'))
        ph = await ctx.new_page(); await ph.set_viewport_size({'width': 375, 'height': 667})
        ph.on('pageerror', lambda e: errs.append('PHONE ' + str(e)))
        await ph.goto(f'{BASE}/?local=1&slot=a0')
        await ph.wait_for_selector('input.code'); await ph.fill('input[placeholder="YOUR NAME"]', 'ANDREAA'); await ph.click('text=JOIN')
        await ph.wait_for_selector('.chars'); await ph.click('.char >> nth=0'); await ph.wait_for_selector('.hats'); await ph.click('.hats .btn >> nth=0')
        await tv.keyboard.press('b'); await tv.wait_for_timeout(600)
        await ph.click('text=PICK A MINIGAME'); await tv.wait_for_timeout(800)
        ids = await tv.evaluate(GAME)
        # 1. every gamepad game's card: no finger on the description (the finger used to land near x 960, y 330)
        for gid in ['charts', 'ghost', 'flood']:
            while await st('s.freeSel') != ids.index(gid):
                await tv.keyboard.press('ArrowDown'); await tv.wait_for_timeout(40)
            await tv.wait_for_timeout(300)
            await tv.screenshot(path=f'{OUT}/card-{gid}.png')
            skin = await tv.evaluate("""(() => { const c = document.querySelector('canvas'), g = c.getContext('2d'), k = c.width / 1280; let n = 0;
              const d = g.getImageData(Math.round(880 * k), Math.round(250 * k), Math.round(180 * k), Math.round(200 * k)).data;
              for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - 255) < 6 && Math.abs(d[i + 1] - 217) < 6 && Math.abs(d[i + 2] - 176) < 6) n++; return n; })()""")
            check(f'{gid} card: no finger on the words', skin == 0, f'{skin} finger pixels')
        # 2. play Kitchen Flood: the MINIGAME! banner reaches the right edge
        await ph.click('text=PLAY IT'); await tv.wait_for_timeout(600)
        await tv.screenshot(path=f'{OUT}/banner.png')
        right = await tv.evaluate("""(() => { const c = document.querySelector('canvas'), g = c.getContext('2d'), k = c.width / 1280;
          const d = g.getImageData(Math.round(1200 * k), Math.round(300 * k), 1, 1).data; return [d[0], d[1], d[2]]; })()""")
        check('MINIGAME! banner reaches the right edge', abs(right[0] - 0x8a) < 30 and abs(right[1] - 0x5b) < 30 and abs(right[2] - 0xd1) < 30, right)
        # 3. wait for the real game, then hold the stick up: no jump. Then press the button: a jump.
        for _ in range(240):
            await asyncio.sleep(0.5)
            if await st("s.phase === 'mg' && s.mg && s.mg.countdown == null && s.mg.data && s.mg.data.pl"): break
        await ph.wait_for_timeout(1500)
        me = await st("s.players.find((p) => p.name === 'ANDREAA').id")
        hOf = lambda: st(f"s.mg.data.pl['{me}'].h")
        await ph.mouse.move(90, 450); await ph.mouse.down(); await ph.mouse.move(90, 380, steps=6)
        peak = 0
        for _ in range(12):
            await ph.wait_for_timeout(150); peak = max(peak, await hOf())
        await ph.mouse.up()
        check('Kitchen Flood: stick held up does not jump', peak < 1, f'height {peak}')
        await ph.mouse.move(300, 450); await ph.mouse.down(); await ph.wait_for_timeout(120); await ph.mouse.up()
        peak = 0
        for _ in range(6):
            await ph.wait_for_timeout(60); peak = max(peak, await hOf())
        check('Kitchen Flood: the button jumps', peak > 20, f'height {peak}')
        await tv.screenshot(path=f'{OUT}/flood.png'); await ph.screenshot(path=f'{OUT}/flood-phone.png')
        check('no page errors', not errs, errs[:3])
        await b.close()
    print(f'{sum(results)}/{len(results)} passed')

asyncio.run(main())
