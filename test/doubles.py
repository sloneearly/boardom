# Doubles: picking partners, one wallet, one turn for two, cutting the pot, the scoreboard, minigames by pair and the ending.
# usage: python3 test/doubles.py   (needs a server on :8080, or BASE=)
from kit import *
async def main(p, k):
    tv = await k.tv_page(p); phs = await k.join(3); a, b, c = phs
    # ---- the lobby
    k.check('singles is what you get if nobody touches it', not await tv.evaluate("JSON.parse(localStorage.getItem('boardom_opts') || '{}').pairs")); t = await k.text(a); k.check('the VIP has both buttons', 'SINGLES' in t and 'DOUBLES' in t); await k.layout('VIP lobby', [a])
    await k.tap(a, 'DOUBLES'); k.check('everybody gets a partner button', await k.until("document.body.textContent.includes('PICK A PARTNER')", 5, page=b)); await tv.wait_for_timeout(300); await k.layout('doubles lobby', phs); await k.shot(a, 'vip'); await k.shot(b, 'lobby_ph')
    sheet = lambda ph, q: ph.evaluate("(q) => { const b = [...document.querySelectorAll('#peek button')].find((x) => x.textContent.includes(q) && !x.disabled); if (!b) return false; b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); return true; }", q)
    await k.tap(a, 'PICK A PARTNER'); await a.wait_for_timeout(200); await k.shot(a, 'sheet'); k.check('SLONE taps ANDREA', await sheet(a, 'ANDREA')); k.check('ANDREA is told', await k.until("document.body.textContent.includes('SLONE WANTS YOU')", 5, page=b)); await tv.wait_for_timeout(300); await k.shot(tv, 'asks')
    await k.tap(b, 'SLONE WANTS YOU'); await b.wait_for_timeout(200); await sheet(b, 'SLONE'); k.check('a pair on both phones', await k.until("document.body.textContent.includes('WITH SLONE')", 5, page=b) and await k.until("document.body.textContent.includes('WITH ANDREA')", 5, page=a)); await tv.wait_for_timeout(300); await k.shot(tv, 'lobby'); await k.layout('lobby with a pair')
    await k.tap(c, 'PICK A PARTNER'); await c.wait_for_timeout(200); k.check('and off the list for ERIC', await c.evaluate("[...document.querySelectorAll('#peek button')].filter((b) => b.disabled && b.textContent.includes('taken')).length") == 2); await sheet(c, 'DONE'); await sheet(a, 'DONE'); await sheet(b, 'DONE')
    # ---- the start: ERIC has nobody, so a seat filler comes in
    await k.admin(cmd='start', turns=5); await k.until("s.phase === 'board'", 40); ids = await k.st('Object.fromEntries(s.players.map(p => [p.name, p.id]))'); S, A, E = ids['SLONE'], ids['ANDREA'], ids['ERIC']
    k.check('four at the table, two pairs', await k.st('s.players.length === 4 && s.b.pairs.length === 2')); mate = await k.st('Object.fromEntries(s.players.map(p => [p.id, p.mate]))'); k.check('the two who picked each other are together', mate[S] == A and mate[A] == S); k.check('and ERIC got a seat filler', await k.st(f"s.players.find(p => p.id === '{mate[E]}').bot"))
    money = lambda: tv.evaluate('Object.fromEntries(window.__G.players.map(p => [p.id, [p.coins, p.soups]]))'); await k.admin(cmd='set', pid=S, coins=31, soups=2); m = await money(); k.check('one wallet and one shelf', m[A] == [31, 2] and m[S] == [31, 2], m); k.check('two places, not four', await k.until("s.players.map(p => p.place).sort().join() === '1,1,2,2'", 3))
    await tv.wait_for_timeout(500); await k.shot(tv, 'rows'); await k.layout('pairs on the scoreboard')
    # ---- a turn
    async def turn(name, **pos):
        for n, q in pos.items(): await k.admin(cmd='set', pid=ids[n], pos=q)
        await tv.evaluate("(id) => { const G = window.__G, x = G.b.pairs.find((q) => q.ids.includes(id)); G.b.order = [G.b.order.find((q) => !x.ids.includes(q)), x.ids[0]]; G.b.bets = Object.fromEntries(G.players.map((p) => [p.id, { on: null, stake: 0 }])); G.b.plan = {}; window.__jump({ kind: 'turn', turn: 2, i: 1 }); }", ids[name])
    await tv.evaluate("(() => { const G = window.__G; G.b.soups = ['r9', 'r19', 'c3']; })()")
    await turn('SLONE', SLONE='r4', ANDREA='r17'); k.check('both phones have the menu', await k.until("document.body.dataset.screen === 'turn'", 6, page=a) and await k.until("document.body.dataset.screen === 'turn'", 6, page=b)); k.check('on one clock', await k.until('s.menu && s.menu.pair.length === 2 && s.menu.secs === 45', 3)); await tv.wait_for_timeout(2300); await k.shot(tv, 'menu'); await k.layout('a pair decides', [a, b]); k.check('ERIC waits', await k.screen(c) == 'wait')
    await k.tap(a, 'MAP'); k.check('the map shows on the TV', await k.until(f"s.menu.look && s.menu.looker === '{S}'", 4)); await tv.wait_for_timeout(700); await k.shot(tv, 'look'); await k.tap(a, 'BACK')
    roll = "(() => { const d = document.querySelector('#main .dicecv'); if (d) d.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); })()"
    await a.wait_for_timeout(400); await a.evaluate(roll); k.check('SLONE has rolled, ANDREA has not', await k.until(f"s.menu.rolled['{S}'] && !s.menu.rolled['{A}']", 5)); await tv.wait_for_timeout(300); await k.shot(tv, 'one_rolled'); await b.evaluate(roll)
    k.check('then the pot', await k.until('s.menu && s.menu.total >= 2', 9)); total = await k.st('s.menu.total'); k.check('both phones cut it', await k.until("document.body.dataset.screen === 'cut'", 4, page=a) and await k.until("document.body.dataset.screen === 'cut'", 4, page=b)); await tv.wait_for_timeout(500); await k.shot(tv, 'cut'); await k.shot(a, 'cut_ph'); await k.layout('cutting the pot', [a, b])
    drag = "(k) => { const b = document.querySelector('.cutbar'), r = b.getBoundingClientRect(); const o = { bubbles: true, cancelable: true, clientX: r.left + r.width * k, clientY: r.top + 9, pointerId: 1 }; b.dispatchEvent(new PointerEvent('pointerdown', o)); b.dispatchEvent(new PointerEvent('pointerup', o)); }"
    await a.evaluate(drag, 1); k.check('the bar gives SLONE all of it', await k.until(f's.menu.cut === {total}', 3)); k.check('ANDREA sees that', await k.until(f"document.querySelectorAll('.cutt b')[0].textContent === '{total}'", 3, page=b)); await k.tap(a, 'GO WITH THIS'); k.check('one yes is not enough', await k.until(f"s.menu.yes['{S}'] && s.menu.total", 3)); await tv.wait_for_timeout(300)
    await b.evaluate(drag, 0); k.check('moving it takes the yes back', await k.until(f"s.menu.cut === 0 && !s.menu.yes['{S}']", 3)); await b.evaluate(drag, 0.5); half = await k.until('s.menu.cut', 3)
    pos0 = await k.st('Object.fromEntries(s.players.map(p => [p.id, p.pos]))'); await k.tap(a, 'GO WITH THIS'); await k.tap(b, 'GO WITH THIS'); k.check('SLONE walks first', await k.until(f"s.cur === s.players.findIndex(p => p.id === '{S}') && s.stage === 'go'", 5)); await tv.wait_for_timeout(500); await k.shot(tv, 'walk')
    async def answer():
        for ph in (a, b, c):
            if await k.screen(ph) in ('choice', 'button', 'victim'): await ph.wait_for_timeout(380); await ph.evaluate("(() => { const b = [...document.querySelectorAll('#main button')].filter((x) => !x.disabled); const n = b.find((x) => /no thanks|keep walking|no deal|not now/i.test(x.textContent)) || b[0]; if (n) n.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); })()")
    seen = False
    for _ in range(200):
        await answer(); seen = seen or await k.st(f"s.stage === 'go' && s.cur === s.players.findIndex(p => p.id === '{A}')")
        if await k.st("s.phase !== 'board' || s.stage === 'over'"): break
        await tv.wait_for_timeout(150)
    k.check('then ANDREA', seen); pos1 = await k.st('Object.fromEntries(s.players.map(p => [p.id, p.pos]))'); k.check('both have moved', pos1[S] != pos0[S] and pos1[A] != pos0[A], [pos0, pos1])
    # one blob walks it all, and the other stays where it is
    await tv.evaluate("window.__G.b.slots = {}"); await turn('SLONE', SLONE='r1', ANDREA='r17'); await k.until("document.body.dataset.screen === 'turn'", 9, page=b); await a.wait_for_timeout(400); await a.evaluate(roll); await b.evaluate(roll); await k.until('s.menu && s.menu.total', 9); await b.wait_for_timeout(400); await a.evaluate(drag, 1); await tv.wait_for_timeout(200); await k.tap(a, 'GO WITH THIS'); await k.tap(b, 'GO WITH THIS')
    for _ in range(200):
        await answer()
        if await k.st("s.phase !== 'board' || s.stage === 'over'"): break
        await tv.wait_for_timeout(150)
    k.check('ANDREA stayed put', await k.st(f"s.players.find(p => p.id === '{A}').pos") == 'r17')
    # ---- partners are never each other's victims
    await k.admin(cmd='set', pid=S, coins=60, soups=2)
    d = await a.evaluate("(() => { document.getElementById('dealsBtn').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return document.getElementById('deals').innerText; })()"); await a.wait_for_timeout(300); await k.tap(a, 'BRIBE'); await a.wait_for_timeout(200); d = await a.evaluate("document.getElementById('deals').innerText"); k.check('no deals with your own partner', 'ERIC' in d and 'ANDREA' not in d, d[:120].replace('\n', ' / ')); await a.evaluate("document.getElementById('dealsBtn').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))")
    # ---- a minigame pays the pair
    READY = "(() => { const g = [...document.querySelectorAll('#main button')].find((b) => b.textContent === 'GOT IT'); if (g) g.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); const w = document.getElementById('warm'); if (w && w.style.display !== 'none' && w.className !== 'set') w.querySelector('button').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); const b = [...document.querySelectorAll('#main button')].find((x) => /READY\\?/.test(x.textContent)); if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); })()"
    async def play(gid):
        await k.admin(cmd='nextmg', id=gid); await tv.evaluate("window.__jump({ kind: 'mg', turn: 3 })"); await k.until(f"s.mg && s.mg.id === '{gid}'", 12)
        for _ in range(160):
            for q in phs: await q.evaluate(READY)
            if await k.st("s.phase === 'mg'"): return True
            await tv.wait_for_timeout(120)
    await tv.evaluate("window.__G.b.bets = {}"); await play('mash'); before = await money(); await k.until("s.phase === 'mg_results' && s.mg.paid", 60); await tv.wait_for_timeout(1300); after = await money(); got = await k.st("Object.fromEntries(s.mg.results.map(r => [r.pid, r.delta]))"); k.check('both payouts go into the wallet', after[S][0] - before[S][0] == got[S] + got[A], [before[S], after[S], got]); await k.shot(tv, 'results'); await k.layout('results by pair')
    await k.until("s.phase !== 'mg_results'", 20); await play('tug'); k.check('partners are on the same side', await k.st(f"s.mg.teams && s.mg.teams.some(t => t.includes('{S}') && t.includes('{A}'))")); await k.until("s.phase === 'mg_results'", 60)
    # ---- a refreshed TV keeps the pairs and the wallet
    before = await money(); snap = await tv.evaluate("JSON.parse(localStorage.getItem('boardom_save') || localStorage.getItem(Object.keys(localStorage).find((q) => (localStorage.getItem(q) || '').includes('\"step\"'))))"); k.check('the save has the pairs in it', len(snap['b']['pairs']) == 2)
    await k.admin(cmd='undo'); await tv.wait_for_timeout(600); await k.admin(cmd='set', pid=A, coins=44); m = await money(); k.check('one wallet after an undo too', m[S][0] == 44 and m[A][0] == 44, m)
    # ---- the ending
    await tv.evaluate("(() => { const G = window.__G; G.b.hist = [1, 2, 3, 4, 5].map((t) => ({ t, s: Object.fromEntries(G.players.map((p, i) => [p.id, Math.floor(t / (i < 2 ? 2 : 3))])) })); G.b.slots = { r6: { owner: G.players[1].id, price: 10 } }; window.__jump({ kind: 'awards' }); })()")
    k.check('the graph', await k.until("s.scene && s.scene.kind === 'graph'", 20)); await tv.wait_for_timeout(4500); await k.shot(tv, 'graph'); await k.layout('graph'); k.check('the trapdoors', await k.until("s.scene && s.scene.kind === 'reveal' && s.scene.out.length", 60, 0.05)); k.check('a pair goes down together', await k.st('s.scene.out.length') % 2 == 0); await tv.wait_for_timeout(700); await k.shot(tv, 'doors'); await k.until("s.phase === 'end'", 60)
    for _ in range(60):
        if await tv.evaluate("(window.__boxes || []).some((q) => /AFTER THE SHOW/.test(q.label))"): break
        await tv.wait_for_timeout(500)
    await tv.wait_for_timeout(600); await k.shot(tv, 'podium'); await k.layout('podium'); k.check('a pair wins', ' & ' in await k.st('s.say') or ' & ' in (await k.st('s.tapes'))[0], await k.st('s.tapes[0]'))
    await tv.wait_for_timeout(5500); await k.admin(cmd='lobby'); await tv.wait_for_timeout(600); k.check('back in the lobby they are still partners', await k.until("document.body.textContent.includes('WITH SLONE')", 5, page=b)); await k.tap(a, 'SINGLES'); await tv.wait_for_timeout(400); await k.admin(cmd='start', turns=5); await k.until("s.phase === 'board'", 40); m = await money(); await k.admin(cmd='set', pid=S, coins=3); m = await money(); k.check('singles again: everybody has their own', m[S][0] == 3 and m[A][0] == 10 and await k.st('!s.b.pairs'), m)
    await k.done()
run(main, 'doubles')
