# Plays several bot shows in a row on one TV and prints what happened: when soup sold, who had none at the end, which
# minigames came up and whether any came back before the rest had been on. The balance numbers in DESIGN.md come from here.
# usage: python3 test/shows.py [bots] [turns] [shows] [speed] [doubles]      BASE=http://localhost:8099 for another server
import asyncio, os, sys, time, json
from playwright.async_api import async_playwright
BOTS, TURNS, SHOWS = (int(sys.argv[i]) if len(sys.argv) > i else d for i, d in ((1, 4), (2, 5), (3, 3)))
SPEED = sys.argv[4] if len(sys.argv) > 4 else '0.02'
DOUBLES = 'doubles' in sys.argv
BASE = os.environ.get('BASE', 'http://localhost:8080')
WATCH = """(() => { window.__w = { soup: [], mg: [], lead: [] }; let last = {}, mg = null;
  setInterval(() => { const s = window.__state(); if (!s || !s.players) return;
    for (const p of s.players) { if (last[p.id] != null && p.soups !== last[p.id]) window.__w.soup.push([s.phase, s.turn, p.name, p.soups - last[p.id]]); last[p.id] = p.soups; }
    const id = s.mg && s.mg.id; if (id && id !== mg) window.__w.mg.push([s.turn, id, !!s.mg.duel]); mg = id || null; }, 15); })()"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        tv = await b.new_page(viewport={'width': 1280, 'height': 720}); errs = []
        tv.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        tv.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'favicon' not in m.text else None)
        await tv.goto(f'{BASE}/tv/?local=1&speed={SPEED}&fresh=1&funoff=1'); await tv.wait_for_function('window.__state && window.__state()')
        if DOUBLES: await tv.evaluate("window.__admin({ cmd: 'opt', k: 'pairs', v: true })")
        for _ in range(BOTS): await tv.keyboard.press('b')
        out = []
        for n in range(SHOWS):
            await tv.evaluate(WATCH if n == 0 else 'window.__w.soup.length = 0, window.__w.mg.length = 0')
            await tv.evaluate(f"window.__admin({{cmd:'start',turns:{TURNS}}})"); t0 = time.time(); stuck = False
            before = None
            while True:
                s = await tv.evaluate("(() => { const s = window.__state(); return [s.phase, s.turn, s.players.map(p => [p.name, p.soups, p.coins]), Object.values(s.b.slots || {}).filter((q) => q.owner).length]; })()")
                if s[1] >= TURNS and s[0].startswith('mg'): before = [x[1] for x in s[2]]
                if s[0] == 'end': break
                if time.time() - t0 > 240: stuck = True; break
                await asyncio.sleep(0.05)
            w = await tv.evaluate('JSON.parse(JSON.stringify(window.__w))'); buys = [x for x in w['soup'] if x[0] == 'board']
            r = {'show': n + 1, 'stuck': stuck, 'first': min([x[1] for x in buys if x[3] > 0], default=None), 'sold': sum(x[3] for x in buys if x[3] > 0), 'none': sum(1 for x in (before or []) if x == 0), 'mg': [x[1] for x in w['mg'] if not x[2]], 'duels': [x[1] for x in w['mg'] if x[2]], 'end': s[2], 'machines': s[3]}
            out.append(r); print(json.dumps(r), flush=True)
            if stuck: print('STUCK', s); break
            await tv.evaluate("window.__admin({cmd:'lobby'})"); await tv.wait_for_timeout(300)
        rounds = [g for r in out for g in r['mg']]; seen, early = set(), []
        for i, g in enumerate(rounds):
            if g in rounds[:i]: early.append((i, g))
        print('machines owned at the end', [r['machines'] for r in out], 'soup at the end', [sorted(x[1] for x in r['end']) for r in out])
        print(f"SHOWS {len(out)} sold by round 2: {sum(1 for r in out if r['first'] and r['first'] <= 2)} of {len(out)}. players without soup before the awards: {sum(r['none'] for r in out)} of {BOTS * len(out)}. minigames {len(rounds)}, repeats {early[:6]}")
        print('ERRORS', len(errs)); [print('  ', e[:300]) for e in errs[:10]]
        await b.close()
asyncio.run(main())
