# The friendly events (js/fun.js). Each is forced with ?funon= and checked: the menu and the opening, the scrapbook,
# the show events, the board events, the minigame events (the instant replay and the roast replay with the VIP's
# skip), the per-player events, and the end of every show (silly awards, a player's own award with a vote, the photo).
# Screenshots go to the folder given (default /tmp/fun).
# usage: python3 test/fun.py [shots folder]   (with the site served on localhost:8080)
import asyncio, sys, json
from playwright.async_api import async_playwright
BASE, OUT = __import__('os').environ.get('BASE', 'http://localhost:8080'), (sys.argv[1] if len(sys.argv) > 1 else '/tmp/fun')
results = []
import os
ONLY = [int(x) for x in os.environ.get('ONLY', '').split(',') if x]  # ONLY=6,8 runs just those sections
want = lambda n: not ONLY or n in ONLY
def check(name, ok, info=''):
    results.append(bool(ok)); print(('PASS ' if ok else 'FAIL ') + name + (f' | {info}' if info else ''), flush=True)

async def tv_page(b, url, seen=None):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 720})
    if seen is not None: await ctx.add_init_script(f"localStorage.setItem('boardom_tv_fun_seen', {json.dumps(json.dumps(seen))})")
    tv = await ctx.new_page(); errs = []
    tv.on('pageerror', lambda e: errs.append(str(e)))
    await tv.goto(f'{BASE}/tv/{url}'); await tv.wait_for_function('typeof window.__front === "function"'); await tv.wait_for_timeout(600)
    return ctx, tv, errs

async def phone(ctx, slot, name, hat=0):
    ph = await ctx.new_page(); await ph.set_viewport_size({'width': 390, 'height': 800}); errs = []
    ph.on('pageerror', lambda e: errs.append(str(e)))
    await ph.goto(f'{BASE}/?local=1&slot={slot}')
    await ph.wait_for_selector('input.code'); await ph.fill('input[placeholder="YOUR NAME"]', name); await ph.click('text=JOIN')
    await ph.wait_for_selector('.chars'); await ph.click('.char:not(.taken) >> nth=0'); await ph.wait_for_selector('.hats'); await ph.click(f'.hats .btn >> nth={hat}')
    ph.errs = errs
    return ph

st = lambda tv, js: tv.evaluate(f'(() => {{ const s = window.__state(); return {js}; }})()')
seen = lambda tv: tv.evaluate("JSON.parse(localStorage.getItem('boardom_tv_fun_seen') || '[]')")
admin = lambda tv, m: tv.evaluate(f'window.__admin({json.dumps(m)})')

async def wait_for(tv, js, secs, every=0.25):
    for _ in range(int(secs / every)):
        try:
            if await st(tv, js): return True
        except Exception: pass
        await asyncio.sleep(every)
    return False

async def show(b, funon, extra='', bots=3, name='VIPPER'):
    ctx, tv, errs = await tv_page(b, f'?local=1&fresh=1&speed=0.12&funon={funon}{extra}')
    ph = await phone(ctx, 'v0', name)
    for _ in range(bots): await tv.keyboard.press('b')
    await tv.wait_for_timeout(400)
    return ctx, tv, errs, ph

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])

        # 1. the menu: rain on the street, a pigeon on the logo, Zimblort's soup stand
        if want(1):
            ctx, tv, errs = await tv_page(b, '?local=1&fresh=1&intro=menu&funon=street,pigeon,stand')
            await tv.wait_for_timeout(1500); await tv.screenshot(path=f'{OUT}/01_menu_fun.png')
            s = await seen(tv)
            check('menu: rain, pigeon and the stand are in the scrapbook once seen', all(x in s for x in ['street', 'pigeon', 'stand']), str(s))
            await tv.mouse.click(1000, 560); await tv.wait_for_timeout(300); await tv.screenshot(path=f'{OUT}/02_sold_out.png')
            await tv.mouse.click(932, 58); await tv.wait_for_timeout(1500); await tv.screenshot(path=f'{OUT}/03_pigeon_gone.png')
            check('no page errors (menu)', not errs, '; '.join(errs[:2]))
            await ctx.close()

        # 2. the opening: a wrong grab, and the Intern filling in for Hosto
        if want(2):
            ctx, tv, errs = await tv_page(b, '?local=1&fresh=1&intro=1&funon=grab,intern')
            await tv.keyboard.press('Enter'); await tv.wait_for_timeout(300)
            T = await tv.evaluate('window.__frontT()') # when each part of the opening starts (js/tv_opening.js)
            for at, nm in [(T['hosto'] + 4.6, 'knock'), (T['grab'] + 0.95, 'grab'), (T['grab'] + 1.6, 'spit'), (T['tunnel'] + 1.5, 'tunnel'), (T['strip'] + 7.6, 'strip'), (T['logo'] + 3.6, 'logo')]:
                await tv.evaluate(f'window.__frontAge({at})'); await tv.wait_for_timeout(350)
                await tv.screenshot(path=f'{OUT}/04_opening_{nm}.png')
            await tv.evaluate(f'window.__frontAge({T["end"] - 0.2})'); await tv.wait_for_timeout(1900); await tv.screenshot(path=f'{OUT}/05_menu_crooked.png')
            sn = await seen(tv); check('opening: the wrong grab and the Intern are in the scrapbook', all(x in sn for x in ['grab', 'intern']), str(sn))
            check('no page errors (opening)', not errs, '; '.join(errs[:2]))
            await ctx.close()

        # 3. the scrapbook in Extras
        if want(3):
            ctx, tv, errs = await tv_page(b, '?local=1&fresh=1&intro=menu&funoff=1', seen=['grab', 'pigeon', 'guest', 'shiny', 'replay', 'skin', 'birthday', 'edge'])
            await tv.wait_for_timeout(1200)
            for k in ['ArrowRight', 'ArrowRight', 'ArrowRight', 'Enter']: await tv.keyboard.press(k); await tv.wait_for_timeout(150)
            for k in ['ArrowDown', 'ArrowDown', 'ArrowDown']: await tv.keyboard.press(k); await tv.wait_for_timeout(120)
            await tv.screenshot(path=f'{OUT}/06_extras.png')
            await tv.keyboard.press('Enter'); await tv.wait_for_timeout(500); await tv.screenshot(path=f'{OUT}/07_scrapbook.png')
            await tv.keyboard.press('Escape'); await tv.wait_for_timeout(300); await tv.screenshot(path=f'{OUT}/08_back_to_extras.png')
            check('no page errors (scrapbook)', not errs, '; '.join(errs[:2]))
            await ctx.close()

        # 4. the show events, all at once
        if want(4):
            ctx, tv, errs, ph = await show(b, 'guest,audience,birthday,sandwich,weather,laugh,famous,fav,cameo,golddie,fan,sidekick,shiny,heckle,gold,hat')
            await admin(tv, {'cmd': 'start', 'turns': 5})
            ok = await wait_for(tv, "s.phase === 'board' && s.turn >= 1", 30)
            f = await st(tv, 's.fun')
            check('show: audience, birthday, sandwich, weather, laugh, guest and the famous guest are on', f['audience'] and f['birthday'] and f['sandwich'] and f['weather'] and f['laugh'] and f['guest'] and f['famous'], json.dumps({k: f[k] for k in ['audience', 'birthday', 'sandwich', 'weather', 'laugh', 'guest', 'famous']}))
            hats = await st(tv, 's.players.map((p) => p.hat)')
            check('birthday: everyone in a party hat', all(h == 'party' for h in hats), str(hats))
            check('per player: shiny, fan and sidekick reach the TV', await st(tv, 's.players.every((p) => p.shiny && p.fan && p.sidekick)'))
            await wait_for(tv, "s.say && s.sayWho === 'carl'", 20)
            check('guest host: Catering Carl does the talking', await st(tv, "s.sayWho") == 'carl')
            await ph.wait_for_selector('.heckles .btn', timeout=20000)
            hk = await ph.evaluate("[...document.querySelectorAll('.heckles .btn')].map((b) => b.textContent)")
            check('the phone has a secret heckle and the party horn', 'TOOT!' in hk and any(h in hk for h in ['KAZOO', 'AIR HORN', 'SLOW CLAP']), str(hk))
            check('gold phone', await ph.evaluate("document.body.classList.contains('gold')"))
            await tv.wait_for_timeout(1500); await tv.screenshot(path=f'{OUT}/09_show_board.png'); await ph.screenshot(path=f'{OUT}/10_phone_gold.png')
            # the famous guest: land next to the booth
            famous, pid = f['famous'], await st(tv, "s.players.find((p) => !p.bot).id")
            await admin(tv, {'cmd': 'land', 'pid': pid, 'pos': famous})
            check('famous guest: landing by the booth gets an autograph', await wait_for(tv, f"s.players.find((p) => p.id === '{pid}').auto", 15))
            await tv.screenshot(path=f'{OUT}/11_autograph.png')
            await admin(tv, {'cmd': 'endgame'})
            check('the end: no crash and the autograph is on the tapes', await wait_for(tv, "s.phase === 'end' && s.tapes.some((x) => /autograph/.test(x))", 60), str(await st(tv, 's.tapes')))
            check('no page errors (show)', not errs and not ph.errs, '; '.join((errs + ph.errs)[:2]))
            await ctx.close()

        # 5. a commercial break, a hat sneeze and Zamblort, in a short show
        if want(5):
            ctx, tv, errs, ph = await show(b, 'ad,sneeze,zam', '&hold=1', bots=3)
            await admin(tv, {'cmd': 'start', 'turns': 5})
            got = {'ad': False, 'skip': False, 'gone': False, 'sneeze': False, 'zam': False}
            for _ in range(900):
                f = await st(tv, "({ ad: !!s.fun.ad, hat: s.players.some((p) => p.hat === 'hosto'), zam: s.fun.zamDone, end: s.phase === 'awards' || s.phase === 'silly' || s.phase === 'end' })")
                if f['ad'] and not got['ad']:
                    got['ad'] = True; await tv.wait_for_timeout(700); await tv.screenshot(path=f'{OUT}/12_ad.png')
                    got['skip'] = await ph.locator('text=SKIP THE AD').count() == 1
                    if got['skip']: await ph.click('text=SKIP THE AD')
                    got['gone'] = await wait_for(tv, "!s.fun.ad", 5)
                if f['hat'] and not got['sneeze']: got['sneeze'] = True; await tv.screenshot(path=f'{OUT}/13_sneeze.png')
                if f['zam'] and not got['zam']: got['zam'] = True; await tv.screenshot(path=f'{OUT}/14_zamblort.png')
                if all(got.values()) or f['end']: break
                await asyncio.sleep(0.25)
            check('commercial break: an ad comes on', got['ad'])
            check('the VIP phone has SKIP THE AD', got['skip'])
            check('the VIP skips it', got['gone'])
            check("hat sneeze: someone wears Hosto's hat for a round", got['sneeze'])
            check('Zamblort turns up', got['zam'])
            check('no page errors (ad, sneeze, zam)', not errs and not ph.errs, '; '.join((errs + ph.errs)[:2]))
            await ctx.close()

        # 6. the roast replay: Bumper Blobs with someone going out first, then the VIP skips it
        if want(6):
            ctx, tv, errs, ph = await show(b, 'replay', '&roast=1&only=bumper&hold=1', bots=4)
            await admin(tv, {'cmd': 'start', 'turns': 5}); await wait_for(tv, "s.phase === 'board'", 30)
            await admin(tv, {'cmd': 'mgnow', 'id': 'bumper'})
            await wait_for(tv, "s.phase === 'mg_intro'", 30); await admin(tv, {'cmd': 'skipwait'})
            check('someone went out first', await wait_for(tv, "s.mg && !!s.mg.firstOut", 120))
            got = await wait_for(tv, "s.phase === 'mg_replay'", 120)
            check('the roast replay plays (the win replay if nobody went out)', got and await st(tv, "s.mg.replay && s.mg.replay.kind === (s.mg.firstOut ? 'roast' : 'win')"), str(await st(tv, '[s.phase, s.mg && s.mg.replay, s.mg && s.mg.firstOut]')))
            await tv.wait_for_timeout(1800); await tv.screenshot(path=f'{OUT}/15_roast.png')
            check('Hosto names the one on the replay', await st(tv, "!!s.mg && !!s.mg.replay && (s.say || '').includes(s.players.find((p) => p.id === s.mg.replay.pid).name)"), await st(tv, 's.say'))
            check('the VIP phone has SKIP REPLAY', await ph.locator('text=SKIP REPLAY').count() == 1)
            if await ph.locator('text=SKIP REPLAY').count(): await ph.click('text=SKIP REPLAY')
            check('the VIP skips it', await wait_for(tv, "s.phase === 'mg_results'", 6))
            check('no page errors (replay)', not errs and not ph.errs, '; '.join((errs + ph.errs)[:2]))
            await ctx.close()

        # 7. the winning replay, the commentary booth, Hosto in the warm-up, the upside-down title, the duck
        if want(7):
            ctx, tv, errs, ph = await show(b, 'replay,booth,practice,upside,skin', '&only=derby&hold=1', bots=3)
            await admin(tv, {'cmd': 'start', 'turns': 5}); await wait_for(tv, "s.phase === 'board'", 30)
            await admin(tv, {'cmd': 'mgnow', 'id': 'derby'})
            await wait_for(tv, "s.phase === 'mg_cut'", 30); await tv.wait_for_timeout(250); await tv.screenshot(path=f'{OUT}/16_upside_title.png')
            await wait_for(tv, "s.phase === 'mg_intro'", 30); await tv.wait_for_timeout(500); await tv.screenshot(path=f'{OUT}/17_practice_hosto.png')
            check('minigame events reach the TV', await st(tv, "s.fun.mg && s.fun.mg.booth && s.fun.mg.practice && s.fun.mg.upside && s.fun.mg.skin"))
            await admin(tv, {'cmd': 'skipwait'})
            await wait_for(tv, "s.phase === 'mg' && s.mg.countdown == null", 30); await tv.wait_for_timeout(2500); await tv.screenshot(path=f'{OUT}/18_booth_duck.png')
            got = await wait_for(tv, "s.phase === 'mg_replay'", 150)
            check('the winning replay plays', got and await st(tv, "s.mg.replay && s.mg.replay.kind") == 'win')
            await tv.wait_for_timeout(2500); await tv.screenshot(path=f'{OUT}/19_win_replay.png')
            check('it ends by itself', await wait_for(tv, "s.phase === 'mg_results'", 15))
            check('no page errors (minigame events)', not errs and not ph.errs, '; '.join((errs + ph.errs)[:2]))
            await ctx.close()

        # 8. the end of every show: silly awards, a player's own award and the vote, the group photo, the bloopers
        if want(8):
            ctx, tv, errs, ph = await show(b, 'edge', '&hold=1', bots=3)
            ph2 = await phone(ctx, 'v1', 'SECOND')
            await ph2.fill('.award input', 'BEST HAIR'); await ph2.click('.award >> text=SAVE'); await tv.wait_for_timeout(300)
            await admin(tv, {'cmd': 'start', 'turns': 5})
            await wait_for(tv, "s.phase === 'board'", 30)
            await wait_for(tv, "s.cur >= 0", 60); await tv.wait_for_timeout(4800); await tv.screenshot(path=f'{OUT}/20_edge_roll.png')
            await wait_for(tv, "s.turn >= 2", 120)
            await admin(tv, {'cmd': 'endgame'})
            check('silly awards come up', await wait_for(tv, "s.phase === 'silly' && s.fun.silly && s.fun.silly.list.length > 0", 60))
            await tv.wait_for_timeout(1500); await tv.screenshot(path=f'{OUT}/21_silly.png')
            check('the award a player wrote goes to a vote', await wait_for(tv, "s.fun.vote && s.fun.vote.title === 'BEST HAIR'", 60))
            await ph2.wait_for_selector('text=BEST HAIR', timeout=5000)
            await tv.screenshot(path=f'{OUT}/22_vote.png'); await ph2.screenshot(path=f'{OUT}/23_vote_phone.png')
            await ph2.click('.grid .btn >> text=VIPPER')
            try: await ph.click('.grid .btn >> nth=0', timeout=5000)
            except Exception as e: await ph.screenshot(path=f'{OUT}/23b_vip_phone.png'); print('VIP phone not on the vote:', await ph.evaluate('document.body.dataset.screen'))
            check('the vote closes with a winner', await wait_for(tv, "s.fun.vote && !s.fun.vote.open && s.fun.vote.winners.length > 0", 20))
            await tv.wait_for_timeout(500); await tv.screenshot(path=f'{OUT}/24_vote_result.png')
            check('the group photo', await wait_for(tv, "s.fun.silly && s.fun.silly.stage === 'photo'", 20))
            await tv.wait_for_timeout(1500); await tv.screenshot(path=f'{OUT}/25_photo_count.png')
            await tv.wait_for_timeout(1200); await tv.screenshot(path=f'{OUT}/26_photo.png')
            check('the end screen', await wait_for(tv, "s.phase === 'end'", 30))
            await ph.wait_for_selector('canvas.photo', timeout=5000); await ph.screenshot(path=f'{OUT}/27_phone_photo.png')
            check('the photo is on the phone, with a SAVE PHOTO button', await ph.locator('text=SAVE PHOTO').count() == 1)
            await ph.wait_for_timeout(1200); await ph.screenshot(path=f'{OUT}/27_phone_photo.png')
            check('the blooper reel rolls after a while', await wait_for(tv, "window.__rec().reelOn", 30), str(await tv.evaluate('[window.__rec(), (window.__state().fun.bloops || []).length]')))
            await tv.wait_for_timeout(1500); await tv.screenshot(path=f'{OUT}/28_bloopers.png')
            await tv.keyboard.press('Enter'); await tv.wait_for_timeout(300)
            check('any button skips the reel', not await tv.evaluate('window.__rec().reelOn'))
            check('no page errors (end of show)', not errs and not ph.errs, '; '.join((errs + ph.errs)[:2]))
            await ctx.close()

        # 9. the rates: roughly 1 in 8, 1 in 25 and 1 in 100
        if want(9):
            ctx, tv, errs = await tv_page(b, '?local=1&fresh=1')
            rates = await tv.evaluate("""(async () => { const F = await import('/js/fun.js'); const n = 40000, c = {}; for (const f of F.FUN) c[f.id] = 0;
              for (let i = 0; i < n; i++) for (const f of F.FUN) if (F.hit(f.id)) c[f.id]++; const out = {}; for (const f of F.FUN) out[f.id] = [c[f.id] / n, f.p]; return out; })()""")
            bad = [k for k, (got, want) in rates.items() if abs(got - want) > max(0.006, want * 0.25)]
            check('each event comes up about as often as it should', not bad, ', '.join(f'{k} {rates[k][0]:.3f} vs {rates[k][1]:.3f}' for k in bad))
            await ctx.close()

        print(f'{sum(results)} of {len(results)} passed')
        await b.close()

asyncio.run(main())
