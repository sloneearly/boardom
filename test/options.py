# What you can do besides roll: the lessons for a turn, for bets and for the Back Room, the free first bet everybody makes
# together, the last call before a minigame, the turn menu and the RULES page. From the fourth playtest: most people never
# used any of it, because nothing told them it was there.
# usage: python3 test/options.py [players 3-8, default 4]
import sys
from kit import *
N = int(sys.argv[1]) if len(sys.argv) > 1 else 4
async def main(p, k):
    tv = await k.tv_page(p, extra='&nomenu=1&stage=1'); phs = await k.join(3); a, b, c = phs
    for _ in range(N - 3): await k.admin(cmd='addbot')
    await k.admin(cmd='start', turns=5); ids = await k.st('Object.fromEntries(s.players.map((p) => [p.name, p.id]))')
    # ---- a turn
    await k.until('s.lesson', 20); await k.tap(a, 'SKIP THIS')
    k.check('a lesson about turns comes before the first one', await k.until("s.lesson && s.lesson.title === 'ON YOUR TURN' && s.lesson.k === 2", 60)); await tv.wait_for_timeout(700); await k.shot(tv, 'turn_lesson'); await k.shot(c, 'turn_lesson_ph'); await k.layout('turn lesson', phs)
    k.check('everybody has an item to try', await k.st("s.players.every((p) => p.items.includes('double'))"))
    await k.until('s.menu && !s.lesson', 40); who = await k.st('s.players[s.cur].name'); ph = phs[NAMES.index(who)]; await tv.wait_for_timeout(2600); t = await k.text(ph)
    k.check('the menu says what comes before the roll', all(q in t for q in ('BEFORE YOU ROLL', 'where you can land', 'Double Dice', 'opens in round 2', 'opens in round 3', 'RULES')), t[:260].replace('\n', ' / '))
    k.check('and what is new', await ph.evaluate("document.querySelectorAll('.btn.fresh').length") >= 2); await k.shot(tv, 'menu'); await k.layout('turn menu', phs)
    for i, q in enumerate(phs): await k.shot(q, f'menu_ph{i}')
    await k.tap(ph, 'RULES'); await ph.wait_for_timeout(300); await k.shot(ph, 'rules'); r = await ph.evaluate("(() => { const b = document.getElementById('peek'); return [b.innerText, b.scrollHeight - b.clientHeight]; })()"); k.check('the rules are on the phone', 'DIRTY COINS' in r[0] and 'BETS' in r[0]); k.check('and fit', r[1] <= 1, r[1])
    await ph.evaluate("[...document.querySelectorAll('#peek button')].pop().dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))"); await k.tap(ph, 'MAP'); await ph.wait_for_timeout(300); await k.tap(ph, 'BACK'); k.check('a door you have opened is not new', not await ph.evaluate("[...document.querySelectorAll('.btn.fresh')].some((x) => x.textContent.startsWith('MAP'))"))
    for q, n in zip(phs, NAMES): # the menu on every size of phone, two items and a long line about the soup
        await tv.evaluate("(id) => { const G = window.__G, p = G.players.find((x) => x.id === id); p.coins = 3; p.items = ['double', 'magnet']; G.b.order = [id, ...G.b.order.filter((x) => x !== id)]; window.__jump({ kind: 'turn', turn: 1, i: 0 }); }", ids[n])
        await k.until("document.body.dataset.screen === 'turn'", 8, page=q); await q.wait_for_timeout(500); await k.shot(q, f'menu_{n}'); await k.layout(f"{n}'s menu", [q])
    await tv.evaluate("window.__G.players.forEach((p) => { p.coins = 10; p.items = ['double']; })")
    # ---- bets
    await tv.evaluate("window.__jump({ kind: 'roll', turn: 2 })"); k.check('round two teaches bets', await k.until("s.lesson && s.lesson.title === 'BETS ARE OPEN'", 8)); k.check('nobody bets before it is over', not await k.st('s.b.sys.bets'))
    k.check('all four pictures', await k.until('s.lesson && s.lesson.k === 3', 60)); await tv.wait_for_timeout(700); await k.shot(tv, 'bet_lesson'); await k.shot(c, 'bet_lesson_ph'); await k.layout('bet lesson', phs)
    k.check('then everybody bets at once', await k.until('s.call', 25)); await tv.wait_for_timeout(900); k.check('every phone has the slip', all([await k.screen(q) == 'bet' for q in phs])); await k.shot(tv, 'free_call'); await k.shot(c, 'free_slip'); await k.layout('free bet', phs)
    coins = await k.st('s.players.map((p) => p.coins)'); k.check('it says it is free', 'free' in await k.text(a))
    for q, n in ((a, 'ANDREA'), (b, 'ERIC')): await k.tap(q, n); await k.tap(q, 'BET 5')
    await tv.wait_for_timeout(500); await k.shot(tv, 'free_call2'); k.check('the call waits for the last one', await k.st('!!s.call')); await k.tap(c, 'MYSELF'); await c.wait_for_timeout(100); k.check('betting on yourself wins triple', 'win 15' in await k.text(c)); await k.shot(c, 'slip_self'); await k.tap(c, 'BET 5')
    k.check('and ends when everybody is in', await k.until('!s.call', 6)); k.check('nobody paid', await k.st('s.players.map((p) => p.coins)') == coins); k.check('all three bets are in', await k.st('Object.values(s.b.bets).filter((x) => x.free && x.stake === 5).length') >= 3)
    await k.until('s.cur >= 0 && s.menu', 40); await tv.wait_for_timeout(2500); await k.shot(tv, 'chip'); await k.layout('bets are in', phs); w = [q for q in phs if await k.screen(q) == 'wait']; k.check('a waiting phone shows its bet', bool(w) and all(['Your bet: 5 on' in await k.text(q) for q in w])); await k.shot(w[-1], 'wait_bet')
    # ---- the last call: round three without the free bet, nobody has bet
    await tv.evaluate("(() => { const G = window.__G; G.b.freeTurn = 0; G.b.bets = {}; G.players.forEach((p) => { p.coins = 12; }); G.b.sys.deals = true; window.__jump({ kind: 'mg', turn: 3 }); })()")
    k.check('last call before the minigame', await k.until("s.call && s.call.title === 'LAST CALL FOR BETS'", 6)); await tv.wait_for_timeout(700); await k.shot(tv, 'last_call'); await k.shot(b, 'slip'); await k.layout('last call', phs)
    await k.tap(a, 'ERIC'); await k.tap(a, 'BET 2'); await k.tap(b, 'No bet'); await k.tap(c, 'SLONE'); await k.tap(c, '10'); await c.wait_for_timeout(80); k.check('the slip says what you win and lose', 'you win 20' in await k.text(c) and 'you lose 10' in await k.text(c)); await k.tap(c, 'BET 10')
    k.check('it ends early', await k.until('!s.call', 5)); k.check('the coins are on the table', await k.st(f"[s.players.find((p) => p.id === '{ids['SLONE']}').coins, s.players.find((p) => p.id === '{ids['ERIC']}').coins].join()") == '10,2')
    k.check('then the minigame', await k.until("s.phase.startsWith('mg')", 12))
    # ---- the button on a waiting phone, after No bet
    await tv.evaluate("(() => { const G = window.__G; G.b.bets = {}; window.__jump({ kind: 'turn', turn: 3, i: 0 }); })()"); await k.until('s.menu', 15); first = await k.st('s.players[s.cur].name'); q = next(x for x, n in zip(phs, NAMES) if n != first)
    await k.until("document.body.dataset.screen === 'bet'", 6, page=q); await k.tap(q, 'No bet'); k.check('changed your mind? The button is still there', await k.until("document.body.textContent.includes('BET ON THE NEXT MINIGAME')", 4, page=q)); await q.wait_for_timeout(300); await k.shot(q, 'wait_button'); await k.layout('waiting, no bet', phs)
    await k.tap(q, 'BET ON THE NEXT'); k.check('and it opens the slip', await k.until("document.body.dataset.screen === 'bet'", 4, page=q))
    # ---- the Back Room
    await tv.evaluate("(() => { const G = window.__G; G.b.sys.deals = false; G.b.bets = {}; G.players.forEach((p) => { p.coins = 12; }); window.__jump({ kind: 'roll', turn: 3 }); })()"); k.check('round three teaches the Back Room', await k.until("s.lesson && s.lesson.title === 'THE BACK ROOM IS OPEN' && s.lesson.k === 3", 60)); await tv.wait_for_timeout(700); await k.shot(tv, 'deal_lesson'); await k.shot(c, 'deal_lesson_ph'); await k.layout('deal lesson', phs)
    await k.until('s.b.sys.deals', 20); await c.wait_for_timeout(500); await c.dispatch_event('#dealsBtn', 'pointerdown'); await c.wait_for_timeout(300); await k.shot(c, 'deals'); d = await c.evaluate("(() => { const b = document.getElementById('deals'); return [b.innerText, b.scrollHeight - b.clientHeight]; })()"); k.check('every deal says what it does', all(x in d[0] for x in ('Send a rival coins', 'Pay somebody to duel', 'Bet one rival', 'Send Security'))); k.check('and they fit', d[1] <= 1, d[1])
    await k.done()
run(main, 'options')
