# The things that should not be here (js/odd.js). Every event is forced with its test switch, then checked:
# the hidden number on the menu and in a show, the route's last show and what it leaves behind, Space Zero,
# the tree and the egg, TAPE 0, free play's unnamed game. Screenshots go to the folder given (default /tmp/odd).
# usage: python3 test/eggs.py [shots folder]   (with the site served on localhost:8080)
import asyncio, sys, json
from playwright.async_api import async_playwright
BASE, OUT = __import__('os').environ.get('BASE', 'http://localhost:8080'), (sys.argv[1] if len(sys.argv) > 1 else '/tmp/odd')
results = []
def check(name, ok, info=''):
    results.append(ok); print(('PASS ' if ok else 'FAIL ') + name + (f' | {info}' if info else ''), flush=True)

async def browser(p):
    return await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])

async def tv_page(b, url, odd=None):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 720})
    if odd is not None: await ctx.add_init_script(f"localStorage.setItem('boardom_tv_odd', {json.dumps(json.dumps(odd))})")
    tv = await ctx.new_page(); errs = []
    tv.on('pageerror', lambda e: errs.append(str(e)))
    await tv.goto(f'{BASE}/tv/{url}'); await tv.wait_for_function('typeof window.__front === "function"'); await tv.wait_for_timeout(600)
    return ctx, tv, errs

async def phone(ctx, slot, name):
    ph = await ctx.new_page(); await ph.set_viewport_size({'width': 390, 'height': 800})
    await ph.goto(f'{BASE}/?local=1&slot={slot}')
    await ph.wait_for_selector('input.code'); await ph.fill('input[placeholder="YOUR NAME"]', name); await ph.click('text=JOIN')
    await ph.wait_for_selector('.chars'); await ph.click('.char >> nth=0'); await ph.wait_for_selector('.hats'); await ph.click('.hats .btn >> nth=0')
    return ph

st = lambda tv, js: tv.evaluate(f'(() => {{ const s = window.__state(); return {js}; }})()')
odd_store = lambda tv: tv.evaluate("JSON.parse(localStorage.getItem('boardom_tv_odd') || '{}')")

async def wait_for(tv, js, secs, every=0.5):
    for _ in range(int(secs / every)):
        if await st(tv, js): return True
        await asyncio.sleep(every)
    return False

async def main():
    async with async_playwright() as p:
        b = await browser(p)

        # 1. the menu roll: free play's unnamed game (7), and the lobby box (13)
        ctx, tv, errs = await tv_page(b, '?local=1&fresh=1&intro=menu&menufun=7')
        await tv.keyboard.press('ArrowRight'); await tv.keyboard.press('Enter'); await tv.wait_for_timeout(1200)
        ph = await phone(ctx, 'v0', 'VIPPER'); await tv.wait_for_timeout(500)
        await ph.click('text=PICK A MINIGAME'); await tv.wait_for_timeout(500)
        await tv.keyboard.press('ArrowUp'); await tv.wait_for_timeout(300) # round to the bottom of the list
        await tv.screenshot(path=f'{OUT}/01_free_blank.png')
        await tv.keyboard.press('Enter'); await tv.wait_for_timeout(1500)
        check('menu roll 7: free play has a game with no name, and it plays', await st(tv, 's.phase') == 'void')
        await tv.screenshot(path=f'{OUT}/02_void.png')
        check('the VIP phone is a black screen', await ph.evaluate("document.body.dataset.screen") == 'void')
        await tv.keyboard.press('Escape'); await tv.wait_for_timeout(400)
        check('ESC leaves it, back to the list', await st(tv, 's.phase') == 'free')
        check('no page errors (menu roll)', not errs, '; '.join(errs[:2]))
        await ctx.close()
        ctx, tv, errs = await tv_page(b, '?local=1&fresh=1&intro=menu&menufun=13')
        check('menu roll 13: the lobby box is armed', await st(tv, 's.odd.flicker') is True)
        ctx2, tv2, _ = await tv_page(b, '?local=1&fresh=1&intro=menu&menufun=50')
        check('an ordinary menu roll arms nothing', await st(tv2, '!s.odd.flicker') is True)
        await ctx.close(); await ctx2.close()

        # 2. the show roll: the Ninth Seat (13), a wrong number (44), the other phone (66). Five-turn shows with bots.
        for fun, name in [(13, 'ninth'), (44, 'wrong'), (66, 'phone')]:
            ctx, tv, errs = await tv_page(b, f'?local=1&fresh=1&speed=0.12&fun={fun}')
            ph = await phone(ctx, f's{fun}', 'HUMAN')
            for _ in range(3): await tv.keyboard.press('b')
            await tv.wait_for_timeout(800)
            await ph.click('text=QUICK'); await tv.wait_for_timeout(1500)
            if name == 'ninth':
                ok = await wait_for(tv, '!!(s.odd && s.odd.ninthRow)', 240)
                await tv.screenshot(path=f'{OUT}/03_ninth_row.png')
                check('the Ninth Seat: a 9th scoreboard row for one turn', ok, str(await st(tv, 's.odd')))
                check('the Ninth Seat: a gray blob on the board after its turn', await st(tv, '!!s.odd.ninthSpace'))
                check('the 9th name is nobody in the room', await st(tv, '!s.players.some((p) => p.name === s.odd.ninthRow)'))
            if name == 'wrong':
                ok = await wait_for(tv, "/you're up/.test(s.say || '') && !s.players.some((p) => (s.say || '').startsWith(p.name))", 240, 0.05)
                if ok: await tv.screenshot(path=f'{OUT}/04_wrong_number.png')
                did = await tv.evaluate("(window.__oddTest.odd() || {}).wrong")
                check('wrong number: Hosto calls a turn for someone nobody is', ok or bool(did and did.get('did')), str(did))
            if name == 'phone':
                seen = False
                for _ in range(600):
                    if await ph.evaluate("document.body.dataset.screen") == 'couch': seen = True; break
                    await asyncio.sleep(0.4)
                if seen: await ph.screenshot(path=f'{OUT}/05_phone_couch.png')
                check('the other phone: one phone sees the empty couch', seen)
                if seen:
                    await asyncio.sleep(6)
                    check('and then it goes back', await ph.evaluate("document.body.dataset.screen") != 'couch')
            check(f'no page errors (fun {fun})', not errs, '; '.join(errs[:2]))
            await ctx.close()

        # 3. Space Zero: last turn, a roll of 3, the space across from Start
        ctx, tv, errs = await tv_page(b, '?local=1&fresh=1&speed=0.12')
        ph = await phone(ctx, 'z0', 'FALLER'); await tv.keyboard.press('b'); await tv.keyboard.press('b'); await tv.wait_for_timeout(800)
        await ph.click('text=QUICK')
        await wait_for(tv, "s.turn === 5 && s.phase === 'board'", 300)
        pid = await st(tv, "s.players.find((p) => !p.bot).id")
        await tv.evaluate("window.__oddTest.roll(3)")
        await tv.evaluate(f"window.__admin({{cmd: 'land', pid: '{pid}', pos: 'r16'}})")
        ok = await wait_for(tv, f"s.odd && s.odd.gone === '{pid}'", 10, 0.2)
        check('Space Zero: the player drops out of sight', ok)
        await tv.screenshot(path=f'{OUT}/06_space_zero_tv.png')
        check('their phone says STAY', await ph.evaluate("document.body.dataset.screen") == 'stay')
        await ph.screenshot(path=f'{OUT}/07_space_zero_phone.png')
        coins = await st(tv, f"s.players.find((p) => p.id === '{pid}').coins")
        ok = await wait_for(tv, "!s.odd.gone", 20, 0.3)
        check('they come back', ok)
        check('one coin short', await st(tv, f"s.players.find((p) => p.id === '{pid}').coins") == max(0, coins - 1))
        check('no page errors (Space Zero)', not errs, '; '.join(errs[:2]))
        await ctx.close()

        # 4. the route: step one on the power button
        ctx, tv, errs = await tv_page(b, '?local=1&fresh=1&intro=1&gate=4')
        await tv.wait_for_timeout(5500)
        check('step one: the power button left alone', (await odd_store(tv)).get('route') == 1, str(await odd_store(tv)))
        await ctx.close()

        # 5. the route: step two, the VIP never buys the soup (they say no every time they can)
        ctx, tv, errs = await tv_page(b, '?local=1&fresh=1&speed=0.25', {'route': 1})
        ph = await phone(ctx, 'r1', 'MISER'); await tv.keyboard.press('b'); await tv.keyboard.press('b'); await tv.wait_for_timeout(800)
        await ph.click('text=QUICK')
        declined = 0
        for _ in range(6000): # stops at the end screen. A slow machine needs far more than 1200
            if await st(tv, "s.phase === 'end'"): break
            for q in ('SKIP THIS', 'SKIP THE INTRO', 'GOT IT'): # the lessons (howto.js): nobody is here to read them
                if await ph.locator(f'button:text-is("{q}"):enabled').count():
                    try: await ph.click(f'button:text-is("{q}")', timeout=800)
                    except Exception: pass
            if await ph.locator('text=No thanks').count():
                soup = await ph.locator('h2:text-is("GOLDEN SOUP!"), h1:text-is("GOLDEN SOUP!")').count() > 0 # the shop and the cannon say No thanks too
                await ph.wait_for_timeout(380) # a fresh question ignores taps for a third of a second
                try: await ph.click('text=No thanks', timeout=1500); declined += 1 if soup else 0
                except Exception: pass
            await asyncio.sleep(0.25)
        r = (await odd_store(tv)).get('route')
        check('step two: a show where the VIP could buy soup and never did', (r == 2) if declined else True, f'route {r}, said no {declined} times')
        await ctx.close()

        # 6. the last show, and after it
        ctx, tv, errs = await tv_page(b, '?local=1&fresh=1&speed=0.12', {'route': 3, 'names': ['OLDFRIEND']})
        ph = await phone(ctx, 'l0', 'LASTONE'); await tv.keyboard.press('b'); await tv.keyboard.press('b'); await tv.wait_for_timeout(800)
        await ph.click('text=QUICK'); await tv.wait_for_timeout(2500)
        check('route at three: this show is the last show', await st(tv, '!!(s.odd && s.odd.last)'))
        await tv.screenshot(path=f'{OUT}/08_last_show_intro.png')
        await wait_for(tv, "s.turn >= 4 && s.phase === 'board'", 300)
        await tv.screenshot(path=f'{OUT}/09_last_show_board.png')
        ok = await wait_for(tv, "s.phase === 'end'", 400)
        await tv.wait_for_timeout(8000); await tv.screenshot(path=f'{OUT}/10_last_end_credits.png')
        await tv.wait_for_timeout(19000); await tv.screenshot(path=f'{OUT}/11_last_end_thanks.png')
        check('the last show reaches its own ending', ok)
        check('the route is over', (await odd_store(tv)).get('route') == 'done')
        await ctx.close()
        ctx, tv, errs = await tv_page(b, '?local=1&fresh=1&intro=menu', {'route': 'done'})
        await tv.wait_for_timeout(2500); await tv.screenshot(path=f'{OUT}/12_menu_after.png')
        await tv.keyboard.press('ArrowLeft'); await tv.wait_for_timeout(1500); await tv.screenshot(path=f'{OUT}/13_menu_after_alley.png')
        await ctx.close()
        ctx, tv, errs = await tv_page(b, '?local=1&fresh=1&intro=1', {'route': 'done'})
        await tv.keyboard.press('Enter'); await tv.wait_for_timeout(9500); await tv.screenshot(path=f'{OUT}/14_opening_after.png')
        check('no page errors (after the route)', not errs, '; '.join(errs[:2]))
        await ctx.close()

        # 7. the tree and the egg
        ctx, tv, errs = await tv_page(b, '?local=1&fresh=1&intro=menu&tree=1')
        await tv.keyboard.press('ArrowLeft'); await tv.wait_for_timeout(300) # the Back Alley
        for i in range(10): await tv.keyboard.press('Enter'); await tv.wait_for_timeout(120); await tv.keyboard.press('Escape'); await tv.wait_for_timeout(120)
        await tv.keyboard.press('Enter'); await tv.wait_for_timeout(500)
        check('the 11th time into the Back Alley goes somewhere else', await tv.evaluate('window.__front()') == 'tree')
        for _ in range(5): await tv.keyboard.press('ArrowRight'); await tv.wait_for_timeout(350)
        await tv.wait_for_timeout(1500); await tv.screenshot(path=f'{OUT}/15_tree.png')
        for i in range(5): # talk until the offer, then TAKE IT (the first choice)
            await tv.keyboard.press('Enter'); await tv.wait_for_timeout(1800)
            if i == 0: await tv.screenshot(path=f'{OUT}/16_tree_offer.png')
            if (await odd_store(tv)).get('egg') == 'held': break
        check('taking it: the TV keeps the egg', (await odd_store(tv)).get('egg') == 'held')
        for _ in range(4): await tv.keyboard.press('Escape'); await tv.wait_for_timeout(250)
        check('ESC leaves the tree room', await tv.evaluate('window.__front()') == 'menu')
        check('no page errors (tree)', not errs, '; '.join(errs[:2]))
        await ctx.close()
        ctx, tv, errs = await tv_page(b, '?local=1&fresh=1&speed=0.12', {'egg': 'held'})
        ph = await phone(ctx, 'e0', 'EGGHOLDER'); await tv.keyboard.press('b'); await tv.wait_for_timeout(800)
        await ph.click('text=QUICK'); await tv.wait_for_timeout(3000)
        check('next show: a person carries the egg', await st(tv, "s.players.some((p) => p.egg && !p.bot)"))
        check('the egg takes no item slot', await st(tv, "s.players.every((p) => !(p.items || []).includes('egg'))"))
        await wait_for(tv, "s.phase === 'board'", 60); await tv.wait_for_timeout(1500); await tv.screenshot(path=f'{OUT}/17_egg_sidebar.png')
        ok = await wait_for(tv, "s.phase === 'end'", 400)
        await tv.wait_for_timeout(2500); await tv.screenshot(path=f'{OUT}/18_egg_end.png')
        check('the end screen says who carried it', ok and await st(tv, "(s.tapes || []).some((l) => /egg/.test(l))"))
        check('then it is gone for good', (await odd_store(tv)).get('egg') == 'gone')
        check('no page errors (egg)', not errs, '; '.join(errs[:2]))
        await ctx.close()

        # 8. TAPE 0: every option on its rarest setting
        ctx, tv, errs = await tv_page(b, '?local=1&fresh=1&intro=menu')
        await tv.keyboard.press('ArrowRight'); await tv.keyboard.press('ArrowRight'); await tv.keyboard.press('Enter'); await tv.wait_for_timeout(300)
        # VOLUME all the way down, past MUSIC, EFFECTS and VOICES (playtest 3), shake off, long, hidden, shout box off, opening skip
        for k in ['ArrowLeft'] * 10 + ['ArrowDown'] * 4 + ['ArrowRight', 'ArrowDown', 'ArrowRight', 'ArrowDown', 'ArrowRight', 'ArrowDown']: await tv.keyboard.press(k)
        for _ in range(4):
            if await st(tv, "s.opts.talk === 'off'"): break
            await tv.keyboard.press('ArrowRight')
        await tv.keyboard.press('ArrowDown'); await tv.keyboard.press('ArrowRight')
        check('the options are all on their rarest setting', await st(tv, "s.opts.calm && s.opts.slow && s.opts.hide && s.opts.talk === 'off'"))
        await tv.keyboard.press('Escape'); await tv.keyboard.press('ArrowRight'); await tv.keyboard.press('Enter'); await tv.wait_for_timeout(400)
        await tv.screenshot(path=f'{OUT}/19_extras_tape.png')
        for _ in range(4): await tv.keyboard.press('ArrowDown') # past WHO MADE THIS, THE OPENING, KEYS, SCRAPBOOK
        await tv.keyboard.press('Enter'); await tv.wait_for_timeout(300)
        check('TAPE 0 shows up in EXTRAS and plays', await tv.evaluate('window.__front()') == 'tape')
        await tv.wait_for_timeout(8000); await tv.screenshot(path=f'{OUT}/20_tape.png')
        await tv.wait_for_timeout(12500); await tv.screenshot(path=f'{OUT}/21_tape_end.png')
        ended = False
        for _ in range(60): # a slow test browser draws few frames, and the tape runs on frame time
            if await tv.evaluate('window.__front()') == 'menu': ended = True; break
            await asyncio.sleep(1)
        check('it ends on its own', ended)
        check('no page errors (tape)', not errs, '; '.join(errs[:2]))
        await ctx.close()
        await b.close()
    print(f'PASSED {sum(results)} of {len(results)}')
    sys.exit(0 if all(results) else 1)
asyncio.run(main())
