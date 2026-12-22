# Runs a full bots-only game on the TV page in local mode and reports phases, minigames and errors.
# usage: python3 test/botgame.py [bots] [speed] [turnsKey]
import asyncio, sys, time
from playwright.async_api import async_playwright
BOTS = int(sys.argv[1]) if len(sys.argv) > 1 else 4
SPEED = sys.argv[2] if len(sys.argv) > 2 else '0.04'
BASE = __import__('os').environ.get('BASE', 'http://localhost:8080')
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        tv = await b.new_page(viewport={'width': 1280, 'height': 720})
        errs = []
        tv.on('console', lambda m: errs.append(m.text) if m.type in ('error', 'warning') else None)
        tv.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await tv.goto(f'{BASE}/tv/?local=1&speed={SPEED}&fresh=1')
        await tv.wait_for_function('window.__state && window.__state()')
        for i in range(BOTS): await tv.keyboard.press('b')
        await tv.keyboard.press('Enter')
        seen, games, last = [], set(), None
        t0 = time.time()
        while time.time() - t0 < 150:
            s = await tv.evaluate('(() => { const s = window.__state(); return {phase: s.phase, turn: s.turn, mg: s.mg && s.mg.id, players: s.players.map(p => `${p.name}:${p.soups}s/${p.coins}c`).join(" ")}; })()')
            key = (s['phase'], s['turn'], s['mg'])
            if key != last: last = key; seen.append(key); print(*key, '|', s['players'], flush=True)
            if s['mg']: games.add(s['mg'])
            if s['phase'] == 'end': break
            await asyncio.sleep(0.05)
        print('RESULT phase', last[0], 'games', len(games), sorted(games))
        print('ERRORS', len(errs)); [print('  ', e[:300]) for e in errs[:10]]
        await b.close()
asyncio.run(main())
