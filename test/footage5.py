# Chunk 5 of the footage changes: who am I, house records, last night, systems that open one round at a time, planning while
# you wait, the tap guard, forks with their names on the arrows, Open Mic read out one at a time, thumbs after a minigame.
# usage: python3 test/footage5.py   (needs a server on :8080, or BASE=)
from kit import *
READY = "(() => { const g = [...document.querySelectorAll('#main button')].find((b) => b.textContent === 'GOT IT'); if (g) g.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); const w = document.getElementById('warm'); if (w && w.style.display !== 'none' && w.className !== 'set') w.querySelector('button').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); const b = [...document.querySelectorAll('#main button')].find((x) => /READY\\?/.test(x.textContent)); if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); })()"
async def main(p, k):
    # ---- a table with somebody new: ?stage makes the test bench behave like the real thing
    tv = await k.tv_page(p, extra='&stage=1'); phs = await k.join(3); a, b, c = phs
    await tv.keyboard.press('b'); await k.admin(cmd='start', turns=10); await k.until("s.phase === 'board'", 40)
    ids = await k.st('Object.fromEntries(s.players.map(p => [p.name, p.id]))'); me = ids['SLONE']
    deals = lambda ph: ph.evaluate("document.getElementById('dealsBtn').style.display !== 'none'")
    k.check('round one: no bets, no Back Room', not await k.st('s.b.sys.bets') and not await deals(a)); await tv.wait_for_timeout(1200); k.check('nobody is asked to bet', all([await k.screen(q) != 'bet' for q in phs]))
    await tv.evaluate("window.__jump({ kind: 'roll', turn: 2 })"); await k.until('s.lesson', 6); await k.tap(a, 'SKIP THIS') or await k.tap(b, 'SKIP THIS'); k.check('round two opens the bets', await k.until('s.b.sys.bets && !s.b.sys.deals', 8)); await tv.wait_for_timeout(700); await k.shot(tv, 'bets'); await k.layout('bets open')
    await tv.evaluate("window.__jump({ kind: 'roll', turn: 3 })"); await k.until("s.lesson && s.lesson.title.startsWith('THE BACK')", 6); await k.tap(a, 'SKIP THIS'); k.check('round three opens the Back Room', await k.until('s.b.sys.deals', 8)); await k.until("s.cur >= 0", 12); await tv.wait_for_timeout(600); k.check('and the button is there', await deals(a) or await deals(b))
    async def turn(name, roll=None, **setup):
        if setup: await k.admin(cmd='set', pid=ids[name], **setup)
        await tv.evaluate("([id, r]) => { const G = window.__G; const rest = G.b.order.filter((x) => x !== id); G.b.order = [rest[0], id, ...rest.slice(1)]; G.b.bets = Object.fromEntries(G.players.map((p) => [p.id, { on: null, stake: 0 }])); G.b.plan = r ? { [id]: { roll: r, vals: [r] } } : {}; window.__jump({ kind: 'turn', turn: 3, i: 1 }); }", [ids[name], roll])
    # ---- planning while you wait
    await turn('ANDREA'); await k.until('s.menu', 5); k.check('a waiting phone can look at its own map', await k.until("document.body.dataset.screen === 'wait' && document.body.textContent.includes('MY MAP')", 6, page=a)); await a.wait_for_timeout(300); await k.layout('waiting', phs)
    await k.tap(a, 'MY MAP'); await a.wait_for_timeout(300); t = await a.evaluate("document.getElementById('peek').innerText"); k.check('with what each roll hits', 'If you roll' in t); await k.shot(a, 'peek'); over = await a.evaluate("(() => { const b = document.getElementById('peek'); return b.scrollHeight - b.clientHeight; })()"); k.check('it fits', over <= 1, over); await a.evaluate("[...document.querySelectorAll('#peek button')].pop().dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))"); k.check('and closes', await a.evaluate("document.getElementById('peek').style.display") == 'none')
    k.check('the TV shows who is still to come', await tv.evaluate("window.__state().b.order.length") == 4); await tv.wait_for_timeout(1500); await k.shot(tv, 'queue')
    # ---- the tap guard
    await turn('SLONE', pos='r5'); await k.until("document.body.dataset.screen === 'turn'", 6, page=a)
    await k.admin(cmd='set', pid=me, pos='r8', coins=5); await tv.evaluate("(m) => { const G = window.__G; G.b.soups = ['r9', 'r19', 'c3']; }", me); await turn('SLONE', 1)
    got = await a.evaluate("new Promise((res) => { const t0 = performance.now(); const iv = setInterval(() => { const b = document.querySelector('#main .list button'); if (document.body.dataset.screen === 'choice' && b) { clearInterval(iv); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); setTimeout(() => res(b.classList.contains('picked')), 60); } if (performance.now() - t0 > 9000) { clearInterval(iv); res('never'); } }, 5); })"); k.check('a tap in the first third of a second does nothing', got is False, got)
    await tv.wait_for_timeout(2600); await k.shot(tv, 'fork'); await k.layout('a fork', [a]); await k.tap(a, 'You can make it'); k.check('a tap after that does', await k.until('!s.junction', 4))
    # every fork, names beside the arrows
    for pos in ('r10', 'r16', 'hub', 'c2', 'c4'):
        await turn('SLONE', 1, pos=pos, coins=5); await k.until('s.junction', 9); await tv.wait_for_timeout(2600); await k.shot(tv, 'fork_' + pos); await k.layout('fork at ' + pos)
    # ---- the lead changes hands
    await tv.evaluate("(m) => { const G = window.__G; for (const q of G.players) q.soups = 0; G.players.find((q) => q.id !== m).soups = 1; G.b.lead = G.players.find((q) => q.id !== m).id; G.players.find((q) => q.id === m).soups = 3; G.b.soups = ['c3']; }", me); await turn('SLONE', 1, pos='r3'); k.check('a new leader gets a moment', await k.until(f"s.b.lead === '{me}' && /first|top/.test(s.say)", 12), await k.st('s.say'))
    # ---- a minigame: names over the blobs, your blob on your phone, a record, a thumb
    async def play(gid, sizes=None):
        await k.admin(cmd='nextmg', id=gid); await tv.evaluate("window.__jump({ kind: 'mg', turn: 4 })"); await k.until(f"s.mg && s.mg.id === '{gid}'", 12)
        for _ in range(160):
            for q in phs: await q.evaluate(READY)
            if await k.st("s.phase === 'mg'"): return True
            await tv.wait_for_timeout(120)
    hold = asyncio.create_task(k.until("(() => { const h = document.getElementById('hold'); return h && h.style.display === 'flex' && h.textContent.includes('THIS IS YOU') && !!h.querySelector('canvas'); })()", 60, 0.05, page=a))
    await play('mash'); k.check('NOW IT COUNTS shows your own blob', await hold); await k.until("s.mg.countdown == null && s.phase === 'mg'", 12); await tv.wait_for_timeout(300); await k.shot(tv, 'tags')
    for _ in range(30): await a.evaluate("(() => { const b = document.querySelector('#main button'); if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); })()")
    await k.until("s.phase === 'mg_results'", 60); k.check('thumbs after the game', await k.until("document.body.textContent.includes('MORE LIKE THIS')", 5, page=a)); await a.wait_for_timeout(300); await k.layout('results', phs); await k.tap(a, 'LESS LIKE THIS'); await k.tap(b, 'MORE LIKE THIS'); await tv.wait_for_timeout(400)
    mem = lambda: tv.evaluate("JSON.parse(localStorage.getItem('boardom_memory'))"); m = await mem(); k.check('they are counted', m['rate'].get('mash') == {'up': 1, 'down': 1, 'dup': 0, 'ddown': 0}, m['rate']); k.check('the first time sets the mark', m['recs'].get('mash', {}).get('who') in NAMES and await k.st('s.mg.record') is None, m['recs'].get('mash')); await tv.wait_for_timeout(1500); await k.shot(tv, 'winner')
    await tv.evaluate("(() => { const m = JSON.parse(localStorage.getItem('boardom_memory')); return m; })()"); await k.until("s.phase !== 'mg_results'", 20)
    v = await tv.evaluate("[...document.scripts].map(s => s.src).join(' ').replace(/.*v=(\\d+).*/s, '$1')"); await tv.evaluate(f"import('/js/memory.js?v={v}').then((M) => {{ const r = M.record('mash'); r.v = 3; r.label = '3 taps'; r.who = 'DORIS'; }})")
    await play('mash'); await k.until("s.mg.countdown == null && s.phase === 'mg'", 12)
    for _ in range(110): await a.evaluate("(() => { const b = document.querySelector('#main button'); if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); })()")
    k.check('beating it is news', await k.until("s.phase === 'mg_results' && s.mg.record && s.mg.record.old.who === 'DORIS'", 60)); k.check('Hosto says whose it was', 'DORIS' in await k.st('s.say'), await k.st('s.say')); await tv.wait_for_timeout(3600); await k.shot(tv, 'record'); await k.layout('a new record'); await k.until("s.phase !== 'mg_results'", 20)
    # ---- Open Mic
    await play('quip'); await k.until("s.mg.data.stage === 'write'", 12)
    for i, q in enumerate(phs): await q.evaluate("(i) => { const t = document.querySelector('#main textarea'); if (t) { t.value = 'answer number ' + i + ' which is about as long as one of these gets'; t.dispatchEvent(new Event('input')); [...document.querySelectorAll('#main button')].pop().dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); } }", i)
    k.check('answers come one at a time', await k.until("s.mg.data.stage === 'read' && s.mg.data.shown === 2", 30)); await tv.wait_for_timeout(300); await k.shot(tv, 'mic'); await k.layout('Open Mic, one answer'); k.check('no vote before the last one', all([await k.screen(q) != 'choice' for q in phs])); k.check('then the vote', await k.until("s.mg.data.stage === 'vote' && s.mg.data.shown === 4", 20))
    # ---- last night
    await tv.evaluate(f"import('/js/memory.js?v={v}').then((M) => M.keepNight({{ win: 'ANDREA', soups: 4, names: ['SLONE', 'ANDREA', 'ERIC'], thefts: [{{ a: 'SLONE', b: 'ANDREA' }}] }}))"); await k.admin(cmd='lobby'); await tv.wait_for_timeout(500); await k.admin(cmd='start', turns=5)
    k.check('Hosto brings up the last show', await k.until("/ANDREA won/.test(s.say)", 60), await k.st('s.say')); k.check('and the robbery', await k.until("/soup off ANDREA|soup of yours/.test(s.say)", 8), await k.st('s.say'))
    await k.done()
run(main, 'footage5')
