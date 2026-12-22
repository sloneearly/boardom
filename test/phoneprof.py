# How smooth the phone is in the games that draw on the phone. One real phone page (390x844, like an iPhone)
# with its CPU slowed down 4 times by Chrome, which is roughly a three-year-old mid-range phone, plus bots.
# Reports frames per second and the worst gap between frames while the game is being played.
# usage: python3 test/phoneprof.py [throttle] [ids]
import asyncio, sys, time
from playwright.async_api import async_playwright
RATE = float(sys.argv[1]) if len(sys.argv) > 1 else 4
IDS = (sys.argv[2] if len(sys.argv) > 2 else 'ops,ctf,props,intern,ghost,steer,bumper,tanks').split(',')
BASE = __import__('os').environ.get('BASE', 'http://localhost:8080')
FRAMES = "(() => { window.__ft = []; let last = performance.now(); const f = (n) => { window.__ft.push(n - last); last = n; requestAnimationFrame(f); }; requestAnimationFrame(f); })()"
MOVE = """(() => { const cv = document.querySelector('#main canvas.opscv, #main canvas.steercv'); if (!cv) return document.body.dataset.screen;
  const r = cv.getBoundingClientRect(), t = performance.now() / 600;
  cv.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 7, clientX: r.left + r.width * 0.2, clientY: r.top + r.height * 0.8 }));
  cv.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 7, buttons: 1, clientX: r.left + r.width * (0.2 + 0.08 * Math.sin(t)), clientY: r.top + r.height * 0.8 - 30 }));
  cv.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 8, clientX: r.left + r.width * 0.7, clientY: r.top + r.height * 0.5 }));
  cv.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 8, buttons: 1, clientX: r.left + r.width * (0.7 + 0.1 * Math.cos(t)), clientY: r.top + r.height * 0.5 }));
  return document.body.dataset.screen; })()"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1280, 'height': 720})
        tv = await ctx.new_page()
        await tv.goto(f'{BASE}/tv/?local=1&fresh=1'); await tv.wait_for_function('window.__state && window.__state()')
        ph = await ctx.new_page(); await ph.set_viewport_size({'width': 390, 'height': 844})
        errs = []; ph.on('pageerror', lambda e: errs.append(str(e)))
        await ph.goto(f'{BASE}/?local=1&slot=pp')
        await ph.wait_for_selector('input.code'); await ph.fill('input[placeholder="YOUR NAME"]', 'PHONE'); await ph.click('text=JOIN')
        await ph.wait_for_selector('.chars'); await ph.click('.char >> nth=0'); await ph.wait_for_selector('.hats'); await ph.click('.hats .btn >> nth=0')
        for _ in range(7): await tv.keyboard.press('b')
        cdp = await ctx.new_cdp_session(ph); await cdp.send('Emulation.setCPUThrottlingRate', {'rate': RATE})
        await ph.evaluate(FRAMES)
        pid = await tv.evaluate("window.__state().players.find(p => p.name === 'PHONE').id")
        for g in IDS:
            await tv.evaluate(f"window.__admin({{cmd:'arcade', id:'{g}', bots:0, solo:'{pid}'}})" if g in ('props', 'intern', 'ghost') else f"window.__admin({{cmd:'arcade', id:'{g}', bots:0}})")
            t0 = time.time(); live = False
            while time.time() - t0 < 120 and not live:
                s = await tv.evaluate("(() => { const s = window.__state(); return [s.phase, s.mg && s.mg.id, !!(s.mg && s.mg.lobby)]; })()")
                if s[0] == 'mg' and s[1] == g and not s[2]: live = True
                elif s[2]: await tv.evaluate("window.__admin({cmd:'skipwait'})") # skip the warm-up
                await asyncio.sleep(0.3)
            if not live: print(g, 'no real play'); await tv.evaluate("window.__admin({cmd:'arcadestop'})"); continue
            await asyncio.sleep(2); await ph.evaluate('window.__ft.length = 0'); t0 = time.time(); scr = ''
            while time.time() - t0 < 6: scr = await ph.evaluate(MOVE); await asyncio.sleep(0.1)
            ft = sorted((await ph.evaluate('window.__ft.slice()'))[3:]) or [0]
            print(f'{g:8s} screen={scr:6s} fps={len(ft) / (time.time() - t0):4.0f}  median gap={ft[len(ft) // 2]:5.1f} ms  p95={ft[int(len(ft) * 0.95)]:5.1f}  worst={ft[-1]:5.0f}', flush=True)
            await tv.evaluate("window.__admin({cmd:'arcadestop'})"); await asyncio.sleep(1.5)
        print('ERRORS', errs[:4])
        await b.close()
asyncio.run(main())
