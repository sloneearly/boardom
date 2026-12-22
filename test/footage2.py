# Chunk 2 of the footage changes: the turn menu, its clock, the camera, and the soup scene.
# usage: python3 test/footage2.py   (needs a server on :8080, or BASE=)
from kit import *
async def main(p, k):
    tv = await k.tv_page(p); phs = await k.join(4); a = phs[0]
    cam = lambda: tv.evaluate('window.__cam()')
    # ---- the VIP sets the clock in the lobby
    await tv.wait_for_timeout(300)
    k.check('the VIP sees the turn timer at 45 s', '45 s' in await k.text(a)); await a.wait_for_timeout(500); o = await a.evaluate(PHONE_JS); k.check('phone layout: VIP lobby', not o, '; '.join(o[:3]))
    await a.click('.turnrow .btn >> nth=1'); k.check('one step up is 60', await k.until('s.opts.turn === 60', 4)); await a.wait_for_timeout(200); await a.click('.turnrow .btn >> nth=0'); k.check('and back to 45', await k.until('s.opts.turn === 45', 4))
    await tv.keyboard.press('b'); await k.admin(cmd='start', turns=10); await k.until("s.phase === 'board'", 40)
    ids = await k.st('Object.fromEntries(s.players.map(p => [p.name, p.id]))'); me = ids['SLONE']
    async def turn(name, **setup):
        for q in ('SLONE',): await k.admin(cmd='set', pid=me, clearItems=True)
        for it in setup.pop('items', []): await k.admin(cmd='set', pid=ids[name], give=it)
        if setup: await k.admin(cmd='set', pid=ids[name], **setup)
        await tv.evaluate("(id) => { const G = window.__G; G.b.order = [id, ...G.b.order.filter((x) => x !== id)]; G.b.bets = {}; G.b.plan = {}; window.__jump({ kind: 'turn', turn: 2, i: 0 }); }", ids[name])
    roll = lambda ph: ph.evaluate("document.querySelector('.dicecv').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))")
    # ---- the menu
    await turn('SLONE', pos='r5', coins=30, items=['double', 'swap'])
    k.check('the menu opens', await k.until('s.menu && s.menu.secs === 45', 5)); k.check('on the phone too', await k.until("document.body.dataset.screen === 'turn'", 4, page=a))
    await tv.wait_for_timeout(2300); c = await cam(); k.check('the camera is in close', c['z'] > 1.9, round(c['z'], 2))
    await k.shot(tv, 'menu'); await k.layout('the turn card', phs)
    for w, h in [(360, 640), (375, 667), (430, 932), (320, 568)]:
        await a.set_viewport_size({'width': w, 'height': h}); await k.tap(a, 'MAP'); await a.wait_for_timeout(250); o = await a.evaluate(PHONE_JS); k.check(f'map page at {w}x{h}', not o, '; '.join(o[:3])); await k.tap(a, 'BACK'); await a.wait_for_timeout(250)
        o = await a.evaluate(PHONE_JS); k.check(f'menu at {w}x{h}', not o, '; '.join(o[:3]))
    await a.set_viewport_size({'width': 375, 'height': 667})
    await k.tap(a, 'MAP'); k.check('the map pulls the TV back', await k.until('s.menu.look === true', 3)); await tv.wait_for_timeout(3600); c = await cam(); k.check('all the way', c['z'] < 0.95, round(c['z'], 2)); await k.shot(tv, 'map'); await k.layout('the map', [a])
    t = await k.text(a); k.check('the map says what each roll hits', 'If you roll' in t and t.count('\n') > 6)
    await k.tap(a, 'BACK'); k.check('and lets it go again', await k.until('s.menu.look === false', 3))
    # ---- bets, deals, items
    left0 = await tv.evaluate('window.__state().menu.end')
    await k.tap(a, 'BET'); await a.wait_for_timeout(300); await k.layout('the bet page', [a]); await k.tap(a, 'ANDREA'); await k.tap(a, 'BET 2'); k.check('a bet from the menu', await k.until(f"s.b.bets['{me}'] && s.b.bets['{me}'].on === '{ids['ANDREA']}'", 4))
    k.check('the clock did not start over', await k.until(f'!!s.menu && s.menu.end === {left0}', 3)); k.check('back on the menu', await k.until("document.body.dataset.screen === 'turn' && document.body.textContent.includes('2 on ANDREA')", 4, page=a))
    await k.tap(a, 'DEALS'); k.check('the Back Room opens from the menu', await a.evaluate("document.getElementById('deals').style.display") == 'flex'); await a.dispatch_event('#dealsBtn', 'pointerdown')
    await k.tap(a, 'ITEMS'); await a.wait_for_timeout(250); await k.layout('the item page', [a]); await k.tap(a, 'SWAPPER'); await a.wait_for_timeout(250); k.check('the Swapper asks who', 'on who?' in await k.text(a)); await k.layout('who', [a]); await k.tap(a, 'BACK'); await k.tap(a, 'ITEMS'); await a.wait_for_timeout(200)
    await k.tap(a, 'DOUBLE DICE'); k.check('the item goes', await k.until(f"!s.players.find(p => p.id === '{me}').items.includes('double')", 4)); k.check('then the menu is back', await k.until("document.body.dataset.screen === 'turn' && document.body.textContent.includes('used: Double Dice')", 8, page=a))
    await k.tap(a, 'ITEMS'); await a.wait_for_timeout(250); k.check('one item a turn', await a.evaluate("[...document.querySelectorAll('#main .list button')].every(b => b.disabled)")); await k.tap(a, 'BACK'); await a.wait_for_timeout(200)
    k.check('two dice: the map goes to twelve', len(await k.st('s.menu.ahead')) == 12)
    # ---- the warning, then the dice roll by themselves
    await tv.evaluate('window.__G.menu.end = window.__state().menu.end - (window.__state().menu.end - Date.now()) + 9000'); await tv.evaluate("0")
    k.check('ten seconds: Hosto says so', await k.until("/seconds|restless|other guests/.test(s.say)", 6), await k.st('s.say')); await tv.wait_for_timeout(700); await k.shot(tv, 'warn')
    await roll(a); k.check('rolling ends the menu', await k.until('!s.menu', 3)); k.check('two dice were thrown', await k.until("s.dice >= 2 || s.junction || s.scene", 9))
    # ---- clock runs out
    await k.admin(cmd='opt', k='turn', v=20); await turn('ANDREA', pos='r20', coins=0); await k.until('s.menu && s.menu.secs === 20', 5)
    k.check('nothing rolls while there is time', await k.st('!!s.menu')); t0 = time.time()
    k.check('the phone starts to shout', await k.until("document.body.classList.contains('hurry')", 14, page=phs[1]), round(time.time() - t0, 1)); await phs[1].wait_for_timeout(300); await k.shot(phs[1], 'hurry')
    k.check('the dice roll by themselves', await k.until('!s.menu && s.stage === "go"', 18), round(time.time() - t0, 1))
    # ---- no limit, slow dice
    await k.admin(cmd='opt', k='turn', v=0); await turn('SLONE', pos='r5', coins=5, items=['slow']); k.check('no limit: no clock', await k.until('s.menu && s.menu.secs === 0', 5)); await a.wait_for_timeout(500); k.check('and no bar on the phone', await a.evaluate("document.getElementById('timer').style.width") in ('0', '0px', ''))
    await k.tap(a, 'ITEMS'); await a.wait_for_timeout(200); await k.tap(a, 'SLOW DICE'); k.check('slow dice: pick a number', await k.until("document.body.textContent.includes('PICK YOUR ROLL')", 6, page=a)); await a.wait_for_timeout(250); await k.layout('pick your roll', [a]); await k.shot(a, 'slow'); await k.tap(a, '3'); k.check('and that is the roll', await k.until('s.stage === "go"', 9) and await k.st('s.dice') in (3, 2, 1, 0, None), await k.st('s.dice'))
    await k.admin(cmd='opt', k='turn', v=45)
    # ---- a bot's turn has no menu
    bot = await k.st('s.players.find(p => p.bot).name'); await turn(bot, pos='r5', coins=0); await tv.wait_for_timeout(600); k.check('bots do not open a menu', not await k.st('s.menu'))
    # ---- the soup scene
    await turn('SLONE', pos='r27', coins=45, items=['slow']); await k.until('s.menu', 5); await tv.evaluate("window.__G.b.soups = ['r28']; window.__G.b.tax = 'r10'"); await a.wait_for_timeout(300); await k.tap(a, 'ITEMS'); await a.wait_for_timeout(200); await k.tap(a, 'SLOW DICE'); await k.until("document.body.textContent.includes('PICK YOUR ROLL')", 6, page=a); await k.tap(a, '1')
    k.check('reaching the soup opens the scene', await k.until("s.scene && s.scene.kind === 'soup'", 12)); await tv.wait_for_timeout(900); await k.shot(tv, 'soup1'); await k.layout('the soup scene', [a]); t0 = time.time()
    await k.tap(a, 'BUY 2'); k.check('two cans', await k.until("s.scene && s.scene.stage === 'buy' && s.scene.k === 2", 4)); await tv.wait_for_timeout(1800); await k.shot(tv, 'soup2'); await k.layout('the can goes up', [a])
    k.check('then the camera finds the next one', await k.until("s.focus && s.b.soups.includes(s.focus.id)", 8)); await tv.wait_for_timeout(1300); await k.shot(tv, 'next'); await k.layout('the next soup'); c = await cam(); k.check('up close', c['z'] > 1.4, round(c['z'], 2))
    k.check('the scene lasts six to ten seconds', await k.until('!s.focus && !s.scene', 8) and 5 < time.time() - t0 < 11, round(time.time() - t0, 1))
    k.check('coins and soups add up', await k.st(f"(() => {{ const p = s.players.find(p => p.id === '{me}'); return p.soups === 2 && p.coins <= 45 - 30 + 8; }})()"))
    # ---- calm mode keeps the camera still
    await k.admin(cmd='opt', k='calm', v=True); await turn('SLONE', pos='r26', coins=5); await k.until('s.menu', 5); await tv.wait_for_timeout(2200); c = await cam(); k.check('calm mode: no zoom', c['z'] < 0.95, round(c['z'], 2)); await k.shot(tv, 'calm'); await k.layout('the turn card in calm mode'); await k.admin(cmd='opt', k='calm', v=False)
    await k.done()
run(main, 'footage2')
