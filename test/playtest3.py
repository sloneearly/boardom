# Checks the changes from Slone's third playtest (three people, every minigame, no board). Local channel, plus one
# check over real WebRTC when a local PeerServer is up (see the end).
#   lobby: the VIP takes out one bot by name, hands VIP to another phone, turns the TV's music down from the phone
#   main menu: the VIP phone sends the TV back to the menu and picks free play from there
#   free play: the room code is on the TV, the list on the phone can be searched and tapped, the VIP can change blob,
#              and the VIP can quit a minigame from the pause menu
#   minigames: Color Panic has no shapes, Musical Stools has one SIT button the whole time, Hot Pot keeps the pass
#              buttons up for everyone, Janken starts with a vote, Blob Derby is first person, the ghost game is dark
#   watching: the JUST WATCH page (a live picture needs the online version)
# usage: python3 test/playtest3.py   (needs a server on :8080. Optional: QS='ps=127.0.0.1:9000&mq=ws://127.0.0.1:8888' for the live picture)
import asyncio, os, time
from playwright.async_api import async_playwright
BASE = __import__('os').environ.get('BASE', 'http://localhost:8080')
OUT = '/tmp/playtest3'
os.makedirs(OUT, exist_ok=True)
PHONE_JS = open(__file__.replace('playtest3.py', 'shots.py')).read().split('PHONE_JS = """')[1].split('"""')[0]
results = []
def check(name, ok, info=''):
    results.append(bool(ok)); print(('PASS ' if ok else 'FAIL ') + name + (' | ' + str(info) if info != '' else ''), flush=True)

async def until(fn, secs=20, step=0.25):
    t0 = time.time()
    while time.time() - t0 < secs:
        v = await fn()
        if v: return v
        await asyncio.sleep(step)
    return None

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
        ctx = await b.new_context(viewport={'width': 1280, 'height': 720})
        tv = await ctx.new_page(); errs = []
        tv.on('pageerror', lambda e: errs.append('TV ' + str(e)))
        await tv.add_init_script('window.__collect = true')
        st = lambda js: tv.evaluate(f'(() => {{ const s = window.__state(); return {js}; }})()')
        await tv.goto(f'{BASE}/tv/?local=1&fresh=1&funoff=1'); await tv.wait_for_function('typeof window.__state === "function"')
        await tv.mouse.click(600, 300); await tv.wait_for_timeout(600)
        phs = []
        for i, nm in enumerate(['SLONE', 'ANDREA', 'ERIC']):
            ph = await ctx.new_page(); await ph.set_viewport_size({'width': 375, 'height': 667})
            ph.on('pageerror', lambda e, i=i: errs.append(f'PHONE{i} ' + str(e)))
            await ph.goto(f'{BASE}/?local=1&slot=t{i}'); await ph.wait_for_selector('input.code')
            await ph.fill('input[placeholder="YOUR NAME"]', nm); await ph.click('text=JOIN')
            await ph.wait_for_selector('.chars'); await ph.click(f'.char:not(.taken) >> nth={i + 8}'); await ph.wait_for_selector('.hats'); await ph.click('.hats .btn >> nth=0')
            phs.append(ph)
        vip, two, three = phs
        check('more blobs: 15 to pick from', await st('s.characters.length') >= 15, await st('s.characters.length'))
        # ---- lobby: bots by name
        for _ in range(3): await vip.click('.chips >> text=+ BOT'); await vip.wait_for_timeout(250)
        await vip.wait_for_timeout(1200) # the picture on a slow machine is a frame behind the game
        bots = await st('s.players.filter(p => p.bot).map(p => p.name)')
        await vip.wait_for_timeout(300)
        o = await vip.evaluate(PHONE_JS); check('VIP lobby layout with bots', not o, '; '.join(o[:3]))
        await vip.click(f'.chips .btn.x >> text={bots[1]}'); await vip.wait_for_timeout(1200)
        left = await st('s.players.filter(p => p.bot).map(p => p.name)')
        check('the VIP takes out the bot it tapped', left == [bots[0], bots[2]], f'{bots} -> {left}')
        # ---- the VIP menu: volume and handing over VIP
        await vip.click('text=VIP MENU'); await vip.wait_for_selector('#vipmenu .volrow')
        before = await tv.evaluate('window.__state().opts.vol.music')
        await vip.click('#vipmenu .volrow >> nth=1 >> text=-'); await vip.wait_for_timeout(300)
        after = await tv.evaluate('window.__state().opts.vol.music')
        check('the VIP turns the music down from the phone', after == before - 1, f'{before} -> {after}')
        await vip.click('#vipmenu .chips >> text=ANDREA'); await vip.wait_for_timeout(500)
        check('VIP handed to ANDREA', await st("s.players.find(p => p.vip).name") == 'ANDREA')
        check('ANDREA phone is the VIP screen now', await until(lambda: two.evaluate("document.body.dataset.screen === 'vip'"), 5))
        await two.click('text=VIP MENU'); await two.wait_for_selector('#vipmenu .chips'); await two.click('#vipmenu .chips >> text=SLONE'); await vip.wait_for_timeout(500)
        check('and back to SLONE', await st("s.players.find(p => p.vip).name") == 'SLONE')
        # ---- main menu from the phone, and free play picked from the phone
        await vip.click('text=MAIN MENU')
        check('the VIP phone sends the TV to the main menu', await until(lambda: tv.evaluate("window.__front() === 'menu'"), 5))
        check('the VIP phone turns into the TV remote', await until(lambda: vip.evaluate("document.body.dataset.screen === 'tvpad'"), 5))
        await tv.wait_for_timeout(1000); await vip.click('[data-k=right]'); await vip.wait_for_timeout(300); await vip.click('[data-k=ok]')
        check('and picks free play from the phone', await until(lambda: tv.evaluate("window.__front() === null && window.__state().mode === 'free'"), 6))
        await vip.click('text=PICK A MINIGAME', timeout=8000); await tv.wait_for_timeout(700)
        o = await vip.evaluate(PHONE_JS); check('remote layout', not o, '; '.join(o[:3]))
        boxes = await tv.evaluate('(window.__boxes || []).map(b => b.label)')
        check('free play shows the room code', any('JOIN' in x for x in boxes) and 'TEST' in boxes, [x for x in boxes if 'JOIN' in x or x == 'TEST'][:3])
        await vip.fill('input.search', 'putt'); await vip.wait_for_timeout(300)
        names = await vip.evaluate("[...document.querySelectorAll('.flist .btn span')].map(s => s.textContent)")
        check('the search finds PUTT LUCK only', names == ['PUTT LUCK'], names)
        await vip.click('.flist .btn >> nth=0'); await tv.wait_for_timeout(300)
        sel = await tv.evaluate("(async () => { const v = new URL(document.querySelector('script[type=module]').src).search; const G = await import('/js/game.js' + v); return G.freeList()[window.__state().freeSel].id; })()")
        check('a tap on the list picks the game on the TV', sel == 'putt', sel)
        check('the search box keeps its text', await vip.input_value('input.search') == 'putt')
        await vip.click('.row3 >> text=BLOB'); await vip.wait_for_selector('.chars')
        await vip.click('.char:not(.taken) >> nth=0'); await vip.wait_for_selector('.hats'); await vip.click('.hats .btn >> nth=3')
        check('the VIP changed blob in free play and is back on the remote', await until(lambda: vip.evaluate("document.body.dataset.screen === 'remote'"), 5))
        # ---- quit a minigame from the pause menu
        await vip.click('text=PLAY IT')
        await until(lambda: st("!!s.mg"), 10); await tv.wait_for_timeout(1500)
        await vip.click('#pauseBtn'); await vip.wait_for_selector('#pmenu >> text=QUIT THIS MINIGAME')
        await vip.screenshot(path=f'{OUT}/pause.png')
        await vip.click('#pmenu >> text=QUIT THIS MINIGAME')
        check('QUIT THIS MINIGAME goes back to the list', await until(lambda: st("s.phase === 'free' && !s.paused"), 8), await st('s.phase'))

        # ---- the minigames
        async def play(gid, bots=0, solo=None):
            extra = f", solo:'{solo}'" if solo else ''
            await tv.evaluate(f"window.__admin({{cmd:'arcade', id:'{gid}', bots:{bots}{extra}}})")
        async def ready_all(): # a game with no practice round shows its rules card first: everyone taps READY
            for ph in phs:
                try:
                    if await ph.evaluate("document.body.dataset.screen === 'ready'"): await ph.click('#main button', timeout=2000)
                except Exception: pass
        async def stop():
            await tv.evaluate("window.__admin({cmd:'arcadestop'})"); await until(lambda: st("s.phase === 'free'"), 10)
        # Color Panic: the buttons are color names and nothing else
        await play('colors')
        ok = await until(lambda: vip.evaluate("document.body.dataset.screen === 'choice' && [...document.querySelectorAll('#main button')].length >= 4"), 40)
        labels = await vip.evaluate("[...document.querySelectorAll('#main button')].map(b => b.textContent)") if ok else []
        check('Color Panic: no shapes on the buttons', ok and all(x in ['RED', 'BLUE', 'GREEN', 'PURPLE', 'ORANGE', 'PINK'] for x in labels), labels)
        await stop()
        # Musical Stools: one SIT button, before and after the music stops
        await play('stools')
        ok = await until(lambda: st("s.mg && s.mg.data && s.mg.data.state === 'music' && !s.mg.lobby && !s.mg.teach"), 130)
        l1 = await vip.evaluate("(document.querySelector('#main button.big') || {}).textContent")
        ok2 = await until(lambda: st("s.mg && s.mg.data && s.mg.data.state === 'stop'"), 20)
        l2 = await vip.evaluate("(document.querySelector('#main button.big') || {}).textContent")
        check('Musical Stools: SIT the whole time', ok and ok2 and l1 == 'SIT' and l2 == 'SIT', f'{l1} / {l2}')
        await stop()
        # Hot Pot: everyone still in has the pass buttons
        await play('hotsoup')
        await until(lambda: vip.evaluate("document.body.dataset.screen === 'ready'"), 30); await ready_all()
        ok = await until(lambda: vip.evaluate("document.body.dataset.screen === 'pot'"), 40)
        await tv.wait_for_timeout(400)
        scr = [await ph.evaluate("document.body.dataset.screen + ':' + document.querySelectorAll('#main button').length") for ph in phs]
        check('Hot Pot: every phone has the pass buttons', ok and all(x.startswith('pot:') and int(x.split(':')[1]) >= 1 for x in scr), scr)
        await stop()
        # Janken: a vote first
        await play('janken')
        await until(lambda: vip.evaluate("document.body.dataset.screen === 'ready'"), 30); await ready_all()
        ok = await until(lambda: vip.evaluate("document.body.textContent.includes('BEST OF 3') && document.body.textContent.includes('BEST OF 5')"), 40)
        check('Janken starts with ONE ROUND / BEST OF 3 / BEST OF 5', ok)
        await stop()
        # Blob Derby: first person, and the phone drives its own car
        await play('derby')
        ok = await until(lambda: vip.evaluate("document.body.dataset.screen === 'kart'"), 40)
        check('Blob Derby is first person on the phone', ok)
        if ok:
            me = await st("s.players.find(p => p.name === 'SLONE').id")
            x0 = await st(f"s.mg && s.mg.data && s.mg.data.pl && s.mg.data.pl['{me}'] && s.mg.data.pl['{me}'].x")
            await vip.wait_for_timeout(1500)
            x1 = await st(f"s.mg && s.mg.data && s.mg.data.pl && s.mg.data.pl['{me}'] && s.mg.data.pl['{me}'].x")
            check('the TV follows the car the phone drives', x0 is not None and x1 is not None and abs(x1 - x0) > 20, f'{x0} -> {x1}')
            await vip.screenshot(path=f'{OUT}/derby.png')
        await stop()
        # the ghost game: a bot is the ghost, the phones are the crew, in the dark
        ghost = await st("s.players.find(p => p.bot).id")
        await play('ghost', 0, ghost)
        ok = await until(lambda: vip.evaluate("document.body.dataset.screen === 'fp' && !!window.__fp"), 40)
        check('the ghost game: the crew is on the dark first-person screen', ok)
        await vip.wait_for_timeout(1200); await vip.screenshot(path=f'{OUT}/ghost.png')
        await stop()
        # Catch the Intern: the hunters get footprints and pings on the phone
        await play('intern', 0, ghost)
        ok = await until(lambda: vip.evaluate("document.body.dataset.screen === 'fp' && !!window.__fp"), 40)
        got = await until(lambda: vip.evaluate("window.__fp && window.__fp.prints() > 0"), 25) if ok else None
        check('Catch the Intern: footprints reach the hunters', ok and got)
        await stop()
        check('no page errors', not errs, errs[:3])
        # ---- just watching
        w = await ctx.new_page(); await w.set_viewport_size({'width': 900, 'height': 700})
        await w.goto(f'{BASE}/?local=1&watch=TEST'); await w.wait_for_timeout(1200)
        check('JUST WATCH opens the watch page', await w.evaluate("document.body.dataset.screen === 'watch' && !!document.querySelector('video.watchvid')"))
        await ctx.close()

        qs = os.environ.get('QS')
        if qs:
            c1 = await b.new_context(viewport={'width': 1280, 'height': 720}); t2 = await c1.new_page()
            await t2.goto(f'{BASE}/tv/?{qs}&fresh=1&nomenu=1')
            s = await until(lambda: t2.evaluate("window.__state && window.__state() && window.__state().net === 'open' && window.__state()"), 30)
            await t2.mouse.click(300, 300)
            c2 = await b.new_context(viewport={'width': 900, 'height': 700}); w2 = await c2.new_page()
            await w2.goto(f"{BASE}/tv/?watch={s['code']}&{qs}")
            live = await until(lambda: w2.evaluate("(() => { const v = document.querySelector('video.watchvid'); return !!v && v.videoWidth > 0 && v.currentTime > 0.2; })()"), 40)
            check('a live picture of the TV over WebRTC', live)
            check('the TV counts the watcher', await t2.evaluate('window.__state().watching') == 1)
            await w2.screenshot(path=f'{OUT}/watch.png')
        await b.close()
    print(f'{sum(results)}/{len(results)} passed')

asyncio.run(main())
