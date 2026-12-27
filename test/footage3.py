# Chunk 3 of the footage changes: Grumbo's slot machines, Bev's bribes, the counters, the Director's two rounds.
# usage: python3 test/footage3.py   (needs a server on :8080, or BASE=)
from kit import *
async def main(p, k):
    tv = await k.tv_page(p); phs = await k.join(2); a, b = phs
    for _ in range(2): await tv.keyboard.press('b')
    await k.admin(cmd='start', turns=10); await k.until("s.phase === 'board'", 40)
    ids = await k.st('Object.fromEntries(s.players.map(p => [p.name, p.id]))'); me, her = ids['SLONE'], ids['ANDREA']
    P = lambda i, f: k.st(f"s.players.find(p => p.id === '{i}').{f}")
    async def do(name, *args, who=None, **setup):
        if setup: await k.admin(cmd='set', pid=who or me, **setup)
        await tv.evaluate('([n, p, a]) => window.__do(n, p, ...a)', [name, who or me, list(args)]); await tv.wait_for_timeout(700)
    slot = lambda i: k.st(f"s.b.slots['{i}'] || null")
    async def quiet(): await k.until('!s.scene && !s.wheel && !s.show && !s.focus', 14); await tv.wait_for_timeout(200)
    # ---- buying one
    await tv.evaluate("window.__G.b.bank = 0"); await do('grumbo', 'r6', True, coins=40, pos='r6')
    k.check('Grumbo pops up', await k.until("s.scene && s.scene.kind === 'slot' && s.sayWho === 'slot'", 4)); await tv.wait_for_timeout(700); await k.shot(tv, 'grumbo'); await k.layout('Grumbo sells', [a])
    k.check('the phone says what it is for', '1 soup at the end' in await k.text(a)); await k.tap(a, 'BUY IT (10)')
    k.check('SLONE owns it', await k.until(f"s.b.slots.r6.owner === '{me}' && s.b.slots.r6.price === 10", 4)); k.check('for ten coins', await k.until(f"s.players.find(p => p.id === '{me}').coins === 30", 3)); k.check('the ten went to the Bank', await k.st('s.b.bank') == 10); await tv.wait_for_timeout(700); await k.layout('sold'); await quiet(); await k.shot(tv, 'board')
    # ---- a rival lands on it
    await do('machine', 'r6', who=her, coins=22, pos='r6'); k.check('ANDREA feeds it 5', await k.until(f"s.players.find(p => p.id === '{me}').coins === 35", 3)); await k.until("s.scene && s.scene.kind === 'reels' && s.scene.n != null", 6); await tv.wait_for_timeout(300); await k.shot(tv, 'reels'); await k.layout('one pull')
    k.check('then she can take it for 15', await k.until("document.body.textContent.includes('TAKE IT (15)')", 8, page=b)); await tv.wait_for_timeout(600); await k.shot(tv, 'taken'); await k.layout("somebody else's machine", [b])
    c0, h0 = await P(me, 'coins'), await P(her, 'coins'); await k.tap(b, 'TAKE IT (15)'); k.check('it changes hands', await k.until(f"s.b.slots.r6.owner === '{her}'", 4)); k.check('and SLONE gets the 15', await k.until(f"s.players.find(p => p.id === '{me}').coins === {c0 + 15} && s.players.find(p => p.id === '{her}').coins === {h0 - 15}", 4)); await tv.wait_for_timeout(600); await k.layout('it changes hands'); await quiet()
    # ---- walking past: asked once a turn, never about your own
    await do('grumbo', 'r6', who=her, coins=60); k.check('Grumbo leaves the owner alone', not await k.st('s.scene'))
    # ---- too poor
    await do('machine', 'w3', coins=4, pos='w3'); k.check('no sale without the coins', await k.st('s.sayWho') == 'slot' and not await k.st('s.scene')); await tv.wait_for_timeout(1500)
    # ---- the wheel
    await do('wheel', coins=30, pos='hub'); k.check('Bev asks', await k.until("document.body.textContent.includes('SLIP BEV 15')", 5, page=a)); await tv.wait_for_timeout(500); await k.layout('the wheel', [a]); labels = await k.st('s.wheel.labels'); k.check('eight slices, two of them bad', len(labels) == 8 and '-5' in labels and 'NADA' in labels)
    await k.tap(a, 'SLIP BEV 15'); k.check('fifteen coins: three soups on the wheel', await k.until("s.wheel && s.wheel.labels.filter(l => l === 'SOUP?!').length === 3", 3)); k.check('paid', await k.until(f"s.players.find(p => p.id === '{me}').coins === 15", 3)); await k.until('s.wheel && s.wheel.idx != null', 8); await tv.wait_for_timeout(500); await k.shot(tv, 'wheel'); await k.layout('the wheel stops'); await quiet()
    await do('wheel', coins=3, pos='hub'); k.check('no coins, no bribe', await k.until('s.wheel && !s.wheel.ask', 4)); await quiet()
    # ---- Carl, Zimblort, Gunnar, Leonard, Pat, the Intern
    await do('shop', coins=30, pos='r17', clearItems=True); await k.until('s.scene && s.scene.cards', 8); await tv.wait_for_timeout(900); await k.shot(tv, 'shop'); await k.layout("Carl's stock is on the TV", [a]); n = await k.st('s.scene.cards.length'); k.check('three things', n == 3); await a.evaluate("document.querySelector('#main .list button').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))"); k.check('the one you take lights up', await k.until('s.scene && s.scene.pick === 0', 3)); await quiet(); k.check('it is in the pocket', len(await P(me, 'items')) == 1)
    await do('zimblortDeal', coins=20, pos='w2'); await tv.wait_for_timeout(1600); await k.shot(tv, 'zim'); await k.layout('Zimblort', [a]); await k.tap(a, 'SAFE'); await quiet()
    await do('cannon', coins=20, pos='r3'); await tv.wait_for_timeout(900); await k.shot(tv, 'cannon'); await k.layout('Gunnar', [a]); await k.tap(a, 'No thanks'); await tv.wait_for_timeout(900)
    await tv.evaluate('window.__G.b.bank = 41'); await do('landOn', coins=5, pos='r12'); await k.until("s.scene && s.scene.kind === 'bank'", 5); await tv.wait_for_timeout(700); await k.shot(tv, 'bank'); await k.layout('Leonard'); k.check('the whole Bank', await k.until(f"s.players.find(p => p.id === '{me}').coins === 46 && s.b.bank === 0", 6)); await quiet()
    await do('landOn', pos='r18', clearItems=True); await k.until("s.show && s.show.who === 'intern'", 5); await tv.wait_for_timeout(500); await k.shot(tv, 'intern'); await k.layout('the Intern'); await quiet()
    await do('landOn', pos='e2'); await k.until("s.show && s.show.kind === 'check' && s.show.q", 8); await tv.wait_for_timeout(600); await k.shot(tv, 'pat'); await k.layout('Pat', [a]); await a.evaluate("document.querySelector('#main .dicecv, #main button').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))"); await quiet()
    # ---- the Director: two rounds, and never the only road to a soup
    bad = 0
    for soups in (['w1', 'r19', 'r23'], ['r9', 'r19', 'r23'], ['c3', 'w1', 'r23']):
        await tv.evaluate("(q) => { window.__G.b.soups = q; window.__G.b.gate = null; }", soups); await do('landOn', pos='r19'); await k.until('s.focus', 5); g = await k.st('s.b.gate')
        if (g == 'm' and 'w1' in soups) or (g == 'o' and ('r9' in soups or 'c3' in soups)): bad += 1
        await tv.wait_for_timeout(300)
        if soups[0] == 'w1': await k.shot(tv, 'dir'); await k.layout('the Director')
        await quiet()
    k.check('never closes the only road to a soup', not bad)
    await tv.evaluate("window.__G.b.gate = 'm'; window.__G.b.gateTill = 5; window.__jump({ kind: 'roll', turn: 5 })"); await tv.wait_for_timeout(600); still = await k.st('s.b.gate'); await tv.evaluate("window.__G.b.gate = 'm'; window.__G.b.gateTill = 5; window.__jump({ kind: 'roll', turn: 6 })"); await tv.wait_for_timeout(600); k.check('and it opens again by itself', still == 'm' and await k.st('s.b.gate') is None, still)
    # ---- the end of the show: one soup for each machine
    await tv.evaluate("([a, b]) => { const G = window.__G; G.b.slots = { r6: { owner: a, price: 10 }, w3: { owner: b, price: 15 }, r14: { owner: b, price: 10 } }; for (const p of G.players) p.soups = 0; }", [me, her]); await do('slotPayout'); await k.until('s.scene && s.scene.shown === 3', 12); await tv.wait_for_timeout(700); await k.shot(tv, 'payout'); await k.layout('the machines pay out', phs)
    k.check('one soup for each machine', (await P(me, 'soups'), await P(her, 'soups')) == (1, 2))
    # ---- owners survive a refresh of the TV
    k.check('the save knows the owners', 'r14' in await tv.evaluate("(window.__jump({ kind: 'roll', turn: 7 }), new Promise((r) => setTimeout(() => r(Object.values(localStorage).find((v) => v.includes('\"slots\"')) || ''), 900)))"))
    await k.done()
run(main, 'footage3')
