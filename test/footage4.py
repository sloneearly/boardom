# Chunk 4 of the footage changes: stealing a soup, the Big Swap, Pat's badge, the last turns, and an ending that keeps quiet.
# usage: python3 test/footage4.py   (needs a server on :8080, or BASE=)
from kit import *
async def main(p, k):
    tv = await k.tv_page(p); phs = await k.join(3); a, b, c = phs
    await tv.keyboard.press('b'); await k.admin(cmd='start', turns=10); await k.until("s.phase === 'board'", 40)
    ids = await k.st('Object.fromEntries(s.players.map(p => [p.name, p.id]))'); me, her, him = ids['SLONE'], ids['ANDREA'], ids['ERIC']
    P = lambda i, f: k.st(f"s.players.find(p => p.id === '{i}').{f}")
    is_ = lambda i, f, v, secs=4: k.until(f"s.players.find(p => p.id === '{i}').{f} === {v}", secs)
    async def do(name, *args, who=None, **setup):
        if setup: await k.admin(cmd='set', pid=who or me, **setup)
        await tv.evaluate('([n, p, a]) => window.__do(n, p, ...a)', [name, who or me, list(args)]); await tv.wait_for_timeout(700)
    async def quiet(secs=16): await k.until('!s.scene && !s.wheel && !s.show && !s.focus', secs); await tv.wait_for_timeout(200)
    async def soups(**kw): await tv.evaluate('(m) => { for (const p of window.__G.players) { p.soups = m[p.name] || 0; p.items = []; } window.__G.b.robbed = {}; }', kw)
    # ---- theft
    await soups(ANDREA=2, ERIC=1); await do('zimPass', coins=24, pos='r25'); k.check('24 coins: Zimblort keeps quiet', not await k.st('s.scene'))
    await do('zimPass', coins=40, pos='r25'); k.check('40 coins: he leans over', await k.until("document.body.textContent.includes('STEAL A SOUP (25)')", 5, page=a)); await tv.wait_for_timeout(600); await k.shot(tv, 'zim'); await k.layout('Zimblort leans over', [a]); await k.tap(a, 'STEAL A SOUP')
    k.check('the phone asks whose', await k.until("document.body.dataset.screen === 'victim'", 5, page=a)); k.check('only people with soup', await k.until("s.scene.kind === 'steal' && s.scene.list.length === 2", 4)); await a.wait_for_timeout(300); await k.tap(a, 'ERIC'); k.check('the hand on the TV follows the phone', await k.until(f"s.scene.aim === '{him}'", 3)); await k.tap(a, 'ANDREA'); await k.until(f"s.scene.aim === '{her}'", 3); await tv.wait_for_timeout(400); await k.shot(tv, 'aim'); await k.layout('whose soup', [a])
    await k.tap(a, 'TAKE IT FROM ANDREA'); k.check('the can changes hands', await is_(her, 'soups', 1) and await is_(me, 'soups', 1)); k.check('for 25', await is_(me, 'coins', 15)); await tv.wait_for_timeout(900); await k.shot(tv, 'stolen'); await k.layout('stolen'); await quiet()
    await do('stealSoup', coins=40); k.check('one can a round for each victim', await k.until(f"s.scene && !s.scene.list.includes('{her}')", 4)); await quiet(30)
    await soups(ANDREA=1); await k.admin(cmd='set', pid=her, give='shield'); await do('stealSoup', coins=40); await a.wait_for_timeout(400); await k.tap(a, 'ANDREA'); await k.tap(a, 'TAKE IT FROM ANDREA'); k.check('a Shield stops it', await k.until("s.scene && s.scene.stage === 'block'", 4)); await tv.wait_for_timeout(500); await k.shot(tv, 'block'); await k.layout('blocked'); k.check('she keeps the can', await is_(me, 'coins', 15) and await P(her, 'soups') == 1); await quiet()
    # ---- the Big Swap
    await soups(ANDREA=2, ERIC=2, SLONE=2); total = await k.st('s.players.reduce((n, p) => n + p.soups, 0)'); await do('bigSwap', coins=30); coins = await tv.evaluate('window.__G.players.reduce((n, p) => n + p.coins, 0)')
    for i in range(3):
        k.check(f'reel {i + 1} waits for a thumb', await k.until("document.body.textContent.includes('STOP')", 8, page=a)); await a.wait_for_timeout(250)
        if i == 1: await k.shot(tv, 'reels'); await k.layout('the reels', [a])
        await k.tap(a, 'STOP'); await k.until(f's.scene && s.scene.stop === {i + 1}', 4)
    await k.until('s.scene && s.scene.done', 6); await tv.wait_for_timeout(400); await k.shot(tv, 'swapped'); await k.layout('swapped'); now = await tv.evaluate('[window.__G.players.reduce((n, p) => n + p.soups, 0), window.__G.players.reduce((n, p) => n + p.coins, 0)]'); k.check('nothing is made or lost', now == [total, coins], f'{now} {total} {coins}'); await quiet()
    # ---- the badge
    await tv.evaluate("(q) => { const p = window.__G.players.find((x) => x.id === q); p.dirty = 9; p.coins = 30; }", her); await do('giveBadge'); k.check('SLONE has the badge, and everybody can see it', await is_(me, 'badge', 'true'))
    await tv.evaluate("window.__G.step = { kind: 'turn', turn: 3, i: 0 }"); await k.admin(cmd='set', pid=me, coins=20); await tv.wait_for_timeout(300); await a.dispatch_event('#dealsBtn', 'pointerdown'); await a.wait_for_timeout(500)
    deals = lambda ph: ph.evaluate("document.getElementById('deals').innerText"); t = await deals(a); k.check('his phone has the file', "PAT'S BADGE" in t and 'ANDREA' in t, t.split('\n')[2:3]); await k.shot(a, 'file'); t2 = await b.evaluate('document.body.innerText'); k.check('hers does not', "PAT'S BADGE" not in t2)
    await k.tap(a, 'SELL SILENCE'); k.check('she gets the offer', await k.until("document.getElementById('offer').textContent.includes('Security file on you')", 4, page=b)); await b.evaluate("document.querySelector('#offer .yes').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))"); k.check('five coins for silence', await is_(me, 'coins', 25) and await is_(her, 'coins', 25))
    await a.wait_for_timeout(700); await a.dispatch_event('#dealsBtn', 'pointerdown'); await a.wait_for_timeout(300); await k.tap(a, 'POINT IT AT'); await a.wait_for_timeout(300); await k.tap(a, 'ERIC'); await tv.evaluate("(id) => { const G = window.__G; G.b.order = [id, ...G.b.order.filter((x) => x !== id)]; window.__jump({ kind: 'turn', turn: 3, i: 0 }); }", her)
    k.check('ERIC is clean, so the badge is his', await is_(him, 'badge', 'true', 8)); await tv.wait_for_timeout(300); await k.layout('the badge moves')
    # ---- the last turns
    await soups(ANDREA=2, ERIC=1); await tv.evaluate("(m) => { const G = window.__G; for (const p of G.players) p.coins = 20; G.players.find((p) => p.id === m).coins = 0; G.b.twist = null; }", me); await do('frenzyIntro')
    k.check('whoever is last picks the floor', await k.until("document.body.textContent.includes('Change the floor')", 14, page=a)); await tv.wait_for_timeout(900); await k.shot(tv, 'floor'); await k.layout('the Director asks', [a])
    want = await k.st('s.scene.cards.map(c => c.label)'); await k.tap(a, want[0]); k.check('and gets it', await k.until('!!s.b.twist', 5), await k.st('s.b.twist')); await quiet(); await k.admin(cmd='opt', k='calm', v=True); await tv.wait_for_timeout(3200); await k.shot(tv, 'floor2'); await k.admin(cmd='opt', k='calm', v=False)
    for tw, js, name in (('gold', "s.b.twist === 'gold'", 'red pays gold'), ('sale', 's.soupCost === 10', 'every can is 10')):
        await tv.evaluate("(t) => { window.__G.b.twist = t; }", tw); await tv.wait_for_timeout(300); k.check(name, await k.st(js))
    await tv.evaluate("window.__G.b.twist = 'gold'"); await do('landOn', coins=0, pos='r4'); k.check('landing on red now pays 16', await is_(me, 'coins', 16, 5), await P(me, 'coins')); await tv.wait_for_timeout(1800)
    # ---- the ending
    await soups(ANDREA=3, ERIC=2, SLONE=1); await tv.evaluate("() => { const G = window.__G; G.b.slots = {}; G.b.hist = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((t) => ({ t, s: Object.fromEntries(G.players.map((p) => [p.id, Math.round(p.soups * t / 10)])) })); G.players.forEach((p, i) => { p.stats.walked = 10 + i; p.stats.mgCoins = 5 * i; }); window.__jump({ kind: 'awards' }); }")
    k.check('first the scoreboard comes down', await k.until('s.b.hide === true', 4)); k.check('then the graph', await k.until("s.scene && s.scene.kind === 'graph'", 5)); await tv.wait_for_timeout(4000); await k.shot(tv, 'graph'); await k.layout('the graph', phs); await k.until("s.phase === 'awards' && s.awards.length", 25); await tv.wait_for_timeout(700); await k.layout('a bonus nobody was told about'); await k.shot(tv, 'bonus')
    k.check('two bonus soups in a ten-turn show', await k.until('s.awards.length === 2 && s.awards[1].winners.length', 20)); t0 = await k.st('s.awards.map(x => x.title)'); k.check('drawn from a list of ten', len(set(t0)) == 2, t0)
    await k.until("s.scene && s.scene.kind === 'reveal'", 60); await tv.wait_for_timeout(1500); await k.shot(tv, 'reveal1'); await k.layout('trapdoors', phs); k.check('nobody is ranked yet', await k.st('s.b.hide') is True)
    k.check('the last door: two left', await k.until('s.scene.last && s.scene.line.length - s.scene.out.length === 2', 25), await k.st('s.players.map(p => p.place)')); await tv.wait_for_timeout(500); await k.shot(tv, 'reveal2'); await k.layout('the last door')
    await k.until('s.scene && s.scene.won', 9); await tv.wait_for_timeout(800); await k.shot(tv, 'reveal3'); await k.layout('the winner'); left = await k.st("s.scene.line.filter(id => !s.scene.out.some(o => o.pid === id)).map(id => s.players.find(p => p.id === id).place)"); k.check('the last one standing is first', left == [1], left)
    k.check('then the podium', await k.until("s.phase === 'end'", 8)); k.check('with the scores back up', not await k.st('s.b.hide')); await tv.wait_for_timeout(1500); await k.layout('the end screen'); tapes = await k.st('s.tapes.join(" | ")'); k.check('the tapes remember the robbery', 'stole a Golden Soup' in tapes, tapes[:200])
    await k.done()
run(main, 'footage4')
