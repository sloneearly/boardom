# How hard the TV works. For the board and every big game, with 8 players, at real speed:
# the time each frame takes to draw (p50 / p95 / worst, in ms) and how busy the page's main thread is.
# A frame has 16.7 ms at 60 fps. Headless Chrome draws on the CPU, so the numbers are worse than a real TV
# with a graphics chip; compare them with each other, not with 16.7.
# usage: python3 test/prof.py [W] [H] [dpr] [ids]     e.g. python3 test/prof.py 1920 1080 1 ops,tanks
import asyncio, sys, time
from playwright.async_api import async_playwright
W, H = int(sys.argv[1]) if len(sys.argv) > 1 else 1920, int(sys.argv[2]) if len(sys.argv) > 2 else 1080
DPR = float(sys.argv[3]) if len(sys.argv) > 3 else 1
ONLY = sys.argv[4].split(',') if len(sys.argv) > 4 else None
BASE = __import__('os').environ.get('BASE', 'http://localhost:8080')
SAMPLE = 8

def stats(ft):
    ft = sorted(ft) or [0]
    return ft[len(ft) // 2], ft[int(len(ft) * 0.95)], ft[-1], len(ft)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=DPR)
        tv = await ctx.new_page()
        cdp = await ctx.new_cdp_session(tv); await cdp.send('Performance.enable')
        errs = []
        tv.on('pageerror', lambda e: errs.append(str(e)))
        await tv.add_init_script('window.__prof = []')
        await tv.goto(f'{BASE}/tv/?local=1&fresh=1')
        await tv.wait_for_function('window.__state && window.__state()')
        async def busy():
            m = {x['name']: x['value'] for x in (await cdp.send('Performance.getMetrics'))['metrics']}
            return m['ScriptDuration'], m['TaskDuration'], m.get('JSHeapUsedSize', 0)
        async def sample(label):
            await tv.evaluate('window.__prof.length = 0'); s0, t0, _ = await busy(); w0 = time.time()
            await asyncio.sleep(SAMPLE)
            s1, t1, heap = await busy(); w = time.time() - w0
            p50, p95, worst, n = stats(await tv.evaluate('window.__prof.slice()'))
            print(f'{label:12s} draw p50={p50:5.1f} p95={p95:5.1f} worst={worst:5.0f}  fps={n / w:4.0f}  script={100 * (s1 - s0) / w:3.0f}%  busy={100 * (t1 - t0) / w:3.0f}%  heap={heap / 1e6:5.1f}MB', flush=True)
        for _ in range(8): await tv.keyboard.press('b')
        await tv.keyboard.press('Enter')
        if not ONLY or 'board' in ONLY:
            await tv.wait_for_function("window.__state().phase === 'board'", timeout=60000)
            await asyncio.sleep(4); await sample('board')
        await tv.evaluate("window.__admin({cmd:'endgame'})")
        await tv.wait_for_function("window.__state().phase === 'end'", timeout=60000)
        await tv.keyboard.press('r'); await asyncio.sleep(1)
        games = await tv.evaluate("import('/js/minigames.js?v=' + [...document.scripts].map(s => s.src).join(' ').replace(/.*v=(\\d+).*/s, '$1')).then(m => m.MINIGAMES.filter(g => g.big || ['steer', 'ops'].includes(g.id)).map(g => g.id))")
        for g in games:
            if ONLY and g not in ONLY: continue
            await tv.evaluate(f"window.__admin({{cmd:'arcade', id:'{g}', bots:0}})")
            try: await tv.wait_for_function(f"window.__state().phase === 'mg' && window.__state().mg.id === '{g}' && !window.__state().mg.lobby", timeout=90000)
            except Exception: print(g, 'did not reach play'); await tv.evaluate("window.__admin({cmd:'arcadestop'})"); continue
            await asyncio.sleep(3); await sample(g)
            await tv.evaluate("window.__admin({cmd:'arcadestop'})"); await asyncio.sleep(1.5)
        print('ERRORS', errs[:5])
        await b.close()
asyncio.run(main())
