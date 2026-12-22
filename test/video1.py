# Checks the game fixes from the video of AI playtest 1 (claude/boardom-playtest-1-video.md), local channel.
#   a tie gives every bet stake back, a clear win still pays (bets on ties)
#   during minigames, shouts sit in the side strips, clear of the 950-pixel game area and the caption
#   during a warm-up, a shout shows in the shouter's own row of the ready list
# Writes pictures to /tmp/v1/. usage: python3 test/video1.py   (needs a server on :8080)
import asyncio, os, json
from playwright.async_api import async_playwright
BASE = __import__('os').environ.get('BASE', 'http://localhost:8080')
OUT = '/tmp/v1'
os.makedirs(OUT, exist_ok=True)
results = []
def check(name, ok, info=''):
    results.append(bool(ok)); print(('PASS ' if ok else 'FAIL ') + name + (' | ' + info if info else ''), flush=True)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1280, 'height': 720})
        tv = await ctx.new_page(); errs = []
        tv.on('pageerror', lambda e: errs.append(str(e)))
        await tv.goto(f'{BASE}/tv/?local=1&fresh=1&speed=0.3&funoff=1')
        await tv.wait_for_function('typeof window.__admin === "function"'); await tv.wait_for_timeout(500)
        for _ in range(8): await tv.evaluate("window.__admin({ cmd: 'addbot' })")
        await tv.wait_for_timeout(300)
        ids = await tv.evaluate("window.__state().players.map((p) => p.id)")
        check('eight bots in the lobby', len(ids) == 8, str(len(ids)))
        a, bb, c = ids[0], ids[1], ids[2]
        before = dict(await tv.evaluate("window.__state().players.map((p) => [p.id, p.coins])"))
        # 1. a tie: every stake goes back, nothing is won, nothing goes to the Bank
        r = await tv.evaluate(f"window.__bets({{ {json.dumps(a)}: {{ on: {json.dumps(a)}, stake: 10 }}, {json.dumps(bb)}: {{ on: {json.dumps(c)}, stake: 5 }} }}, {json.dumps(ids)}, true)")
        after = dict(r['coins'])
        check('tie: stakes come back, no winnings', after[a] == before[a] + 10 and after[bb] == before[bb] + 5 and not r['won'] and not r['lost'], json.dumps(r))
        # 2. a clear win still pays: 5 on the winner pays stake + 2x, 10 on a loser goes to the Bank
        before = after
        r = await tv.evaluate(f"window.__bets({{ {json.dumps(a)}: {{ on: {json.dumps(c)}, stake: 5 }}, {json.dumps(bb)}: {{ on: {json.dumps(a)}, stake: 10 }} }}, [{json.dumps(c)}], false)")
        after = dict(r['coins'])
        check('a clear win still pays and a loss still costs', after[a] == before[a] + 15 and after[bb] == before[bb] and len(r['won']) == 1 and len(r['lost']) == 1, json.dumps(r))

        # 3. shouts in a running minigame sit in the side strips
        await tv.evaluate("window.__admin({ cmd: 'start', turns: 5 })"); await tv.wait_for_timeout(1500)
        await tv.evaluate("window.__admin({ cmd: 'mgnow', id: 'extras' })")
        await tv.wait_for_function("window.__state().phase === 'mg_intro' && window.__state().mg && window.__state().mg.lobby", timeout=60000)
        # warm-up: a shout in the ready list
        for i, pid in enumerate(ids[:3]):
            await tv.evaluate(f"window.__heckle({json.dumps(pid)}, {json.dumps(['LOL', 'HURRY UP', 'BOO!'][i])})")
        await tv.wait_for_timeout(500); await tv.screenshot(path=f'{OUT}/1_warmup_shouts.png')
        await tv.evaluate("window.__admin({ cmd: 'skipwait' })")
        await tv.wait_for_function("window.__state().phase === 'mg' && window.__state().mg.countdown == null", timeout=60000)
        await tv.wait_for_timeout(1500)
        SHOUTS = ["LET'S GO!", 'HURRY UP', 'BOO!', 'LOL', 'NICE', 'RIGGED', 'DAMN SOUP', 'LARRYYYY!!']
        for i, pid in enumerate(ids):
            await tv.evaluate(f"window.__heckle({json.dumps(pid)}, {json.dumps(SHOUTS[i])})")
        await tv.wait_for_timeout(450); await tv.screenshot(path=f'{OUT}/2_game_shouts.png')
        boxes = await tv.evaluate("window.__heckleBoxes ? window.__heckleBoxes() : []")
        inside = [bx for bx in boxes if not (bx['x1'] <= 165 or bx['x0'] >= 1115)]
        low = [bx for bx in boxes if bx['y1'] > 660 or bx['y0'] < 440]
        check('eight shouts on screen', len(boxes) == 8, str(len(boxes)))
        check('no shout inside the 950-pixel game area', not inside, json.dumps(inside[:2]))
        check('shouts stay under the banners and above the caption', not low, json.dumps(low[:2]))
        overl = [(i, j) for i in range(len(boxes)) for j in range(i + 1, len(boxes)) if min(boxes[i]['x1'], boxes[j]['x1']) - max(boxes[i]['x0'], boxes[j]['x0']) > 1 and min(boxes[i]['y1'], boxes[j]['y1']) - max(boxes[i]['y0'], boxes[j]['y0']) > 1]
        check('shouts do not overlap each other', not overl, str(overl))
        check('no page errors', not errs, '; '.join(errs[:2]))
        await ctx.close(); await b.close()
    print(f'{sum(results)} of {len(results)} passed')

asyncio.run(main())
