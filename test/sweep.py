# Plays every minigame from the admin menu at several player counts, bots only, and reports
# crashes, games that never finish, and TV frame times. No phones, so it is quick.
# usage: python3 test/sweep.py [speed] [counts] [ids]
#   python3 test/sweep.py 0.3 1,2,3,8          every game at 1, 2, 3 and 8 players
#   python3 test/sweep.py 1 8 ops,tanks        two games at real speed with 8 players
import asyncio, sys, time
from playwright.async_api import async_playwright
SPEED = sys.argv[1] if len(sys.argv) > 1 else '0.3'
COUNTS = [int(x) for x in (sys.argv[2] if len(sys.argv) > 2 else '1,2,3,8').split(',')]
ONLY = sys.argv[3].split(',') if len(sys.argv) > 3 else None
BASE = __import__('os').environ.get('BASE', 'http://localhost:8080')

# every frame the TV draws, how long since the last one and how long the draw took
FRAMES_JS = """(() => {
  window.__ft = []; let last = performance.now();
  const loop = (now) => { window.__ft.push(now - last); last = now; requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
})()"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        tv = await b.new_page(viewport={'width': 1280, 'height': 720})
        errs = []
        tv.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        tv.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await tv.goto(f'{BASE}/tv/?local=1&speed={SPEED}&fresh=1')
        await tv.wait_for_function('window.__state && window.__state()')
        games = await tv.evaluate("import('/js/minigames.js?v=' + [...document.scripts].map(s => s.src).join(' ').replace(/.*v=(\\d+).*/s, '$1')).then(m => m.MINIGAMES.map(g => [g.id, g.min || 1, g.max || 8]))")
        await tv.evaluate(FRAMES_JS)
        bad = []
        for gid, mn, mx in games:
            if ONLY and gid not in ONLY: continue
            for n in COUNTS:
                if n < mn or n > mx: continue
                e0 = len(errs)
                await tv.evaluate('window.__ft.length = 0')
                await tv.evaluate(f"window.__admin({{cmd:'arcade', id:'{gid}', pids:[], bots:{n}}})")
                t0 = time.time(); started = False; done = False
                while time.time() - t0 < 400:
                    s = await tv.evaluate("(() => { const s = window.__state(); return [s.phase, s.mg && s.mg.id]; })()")
                    if s[1] == gid: started = True
                    if started and s[0] == 'lobby': done = True; break
                    await asyncio.sleep(0.25)
                ft = await tv.evaluate('window.__ft.slice()')
                ft = sorted(ft[5:]) or [0]
                p50, p95, worst = ft[len(ft) // 2], ft[int(len(ft) * 0.95)], ft[-1]
                long = sum(1 for x in ft if x > 50)
                new = errs[e0:]
                tag = 'OK ' if done and not new else 'BAD'
                line = f'{tag} {gid:10s} n={n} {time.time() - t0:6.1f}s frames={len(ft)} p50={p50:.1f} p95={p95:.1f} worst={worst:.0f} over50ms={long}'
                print(line, flush=True)
                if not done: bad.append(f'{gid} n={n}: never got back to the lobby (phase {s[0]})'); await tv.evaluate("window.__admin({cmd:'arcadestop'})"); await asyncio.sleep(1)
                for x in new: bad.append(f'{gid} n={n}: {x[:300]}')
        print('PROBLEMS', len(bad))
        for x in bad: print('  ', x)
        await b.close()
asyncio.run(main())
