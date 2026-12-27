# Chunk 1 of the footage changes: the opening soup, steps to the soup, no repeated minigames, the short card, Rally's clock.
# usage: python3 test/footage1.py   (needs a server on :8080, or BASE=)
from kit import *
async def main(p, k):
    tv = await k.tv_page(p); phs = await k.join(2); vip, two = phs; me = lambda i: f's.players.find(p => p.name === "{NAMES[i]}")'
    for _ in range(2): await tv.keyboard.press('b')
    # ---- the opening soup
    await k.admin(cmd='start', turns=5)
    k.check('QUICK: the first soup costs 10', await k.until('s.soupCost === 10 && s.b.soups.length', 10), await k.st('s.soupCost'))
    k.check('three soups are out', await k.st('s.b.soups.length') == 3)
    d = await k.st(f'{me(0)}.toSoup'); k.check('the opening soup is within eight steps of Start', 1 <= d <= 8, d)
    await k.until("s.phase === 'board'", 40); await k.until(f"!s.players.some(p => p.toSoup == null)", 5)
    # put SLONE one step before a soup with 10 coins
    soup = 'r9'; await tv.evaluate("window.__G.b.soups[0] = 'r9'; window.__G.b.gate = null; window.__G.b.soups = [...new Set(window.__G.b.soups)]; while (window.__G.b.soups.length < 3) window.__G.b.soups.push('r28')") # right after the fork at r8
    v = await tv.evaluate("[...document.scripts].map(s => s.src).join(' ').replace(/.*v=(\\d+).*/s, '$1')")
    before = await tv.evaluate(f"import('/js/board.js?v={v}').then(m => m.before('{soup}', 1))")
    await k.admin(cmd='set', pid=await k.st(f'{me(0)}.id'), pos=before, coins=10)
    k.check('the TV knows how far it is', await k.until(f'{me(0)}.toSoup === 1', 5), (await k.st(f'{me(0)}.toSoup'), await k.st(f'{me(0)}.pos'), before, soup, await k.st('s.b.soups'))); await k.shot(tv, 'board')
    bought, fork_text = None, ''
    for _ in range(900):
        for i, ph in enumerate(phs):
            s = await k.screen(ph)
            if s in ('dice', 'turn'): await ph.evaluate("document.querySelector('.dicecv') && document.querySelector('.dicecv').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))")
            elif s == 'choice':
                t = await k.text(ph)
                if i == 0 and 'BUY 1 SOUP' in t and not bought: bought = t; await k.shot(ph, 'soup_phone'); await k.shot(tv, 'soup_tv'); await k.tap(ph, 'BUY 1 SOUP')
                elif 'Which way' in t and i == 0 and not fork_text: fork_text = t; await k.shot(ph, 'fork_phone'); await k.shot(tv, 'fork_tv'); await k.layout('a fork', [ph]); await k.tap(ph, 'You can make it')
                elif not await k.tap(ph, 'No thanks'): await ph.evaluate("(() => { const b = [...document.querySelectorAll('#main button:not(:disabled)')]; if (b.length) b[b.length - 1].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })) || b[b.length - 1].click(); })()")
        if bought: break
        if await k.st("s.phase.startsWith('mg')"): await k.admin(cmd='skipstep')
        await tv.wait_for_timeout(100)
    k.check('the fork says how far the soup is down each road', 'SOUP IN 1. You can make it' in fork_text and fork_text.count('SOUP IN') == 2, repr(fork_text))
    k.check('SLONE is offered the soup for 10', bought and 'BUY 1 SOUP (10)' in bought, bought)
    k.check('and gets it', await k.until(f'{me(0)}.soups === 1', 6)); k.check('the next one costs SLONE 20', await k.until("s.players[s.cur] && s.players[s.cur].name === 'SLONE' && s.soupCost === 20", 3))
    k.check('three soups are out again', await k.until('s.b.soups.length === 3', 10))
    # ---- NORMAL: no opening price
    await k.admin(cmd='lobby'); await tv.wait_for_timeout(400); await k.admin(cmd='start', turns=10); await tv.wait_for_timeout(500)
    k.check('NORMAL: the first soup is half price too', await k.until('s.maxTurns === 10 && s.soupCost === 10', 5), await k.st('[s.phase, s.soupCost, s.maxTurns]'))
    # ---- forks say how far
    fork = await tv.evaluate(f"import('/js/board.js?v={v}').then(m => Object.values(m.NODES).filter(n => n.next.length > 1).map(n => n.id))"); k.check('forks found', len(fork) >= 4, fork)
    # ---- a game everybody knows gets the short card
    await k.admin(cmd='lobby'); await tv.wait_for_timeout(400); await k.admin(cmd='start', turns=5)
    async def round_of(gid): await k.admin(cmd='nextmg', id=gid); await tv.evaluate("window.__jump({ kind: 'mg', turn: 2 })"); return await k.until(f"s.mg && s.mg.id === '{gid}'", 10)
    await k.until("s.phase === 'board'", 40); await round_of('mash')
    k.check('new game: there is a lesson', await k.until('s.mg && s.mg.teach', 12)); await k.lesson(vip, two)
    k.check('new game: there is a warm-up', await k.until("s.phase === 'mg_intro' && s.mg.lobby", 12))
    await k.tap(vip, 'READY'); await k.tap(two, 'READY')
    k.check('it runs', await k.until("s.phase === 'mg'", 40)); k.check('it ends', await k.until("s.phase === 'mg_results'", 60))
    await k.until("s.phase !== 'mg_results'", 20); await round_of('mash')
    await k.until('s.mg', 16); k.check('second time: known', await k.st('s.mg.known') is True)
    k.check('the VIP can skip the title', await k.until("document.getElementById('main').innerText.includes('SKIP THE INTRO')", 6, page=vip)); await k.tap(vip, 'SKIP THE INTRO')
    k.check('a card, no warm-up', await k.until("s.phase === 'mg_intro' && !s.mg.lobby && !s.mg.practice", 6)); await tv.wait_for_timeout(500); await k.shot(tv, 'known_card'); await k.shot(vip, 'known_phone')
    await k.layout('the short card', phs)
    k.check('straight into the game', await k.until("s.phase === 'mg'", 9)); await k.until("s.phase === 'mg_results'", 60)
    mem = await tv.evaluate("JSON.parse(localStorage.getItem('boardom_memory'))"); k.check('the TV remembers both people', set(mem['known']) == {'SLONE', 'ANDREA'} and 'mash' in mem['known']['SLONE']['g'], list(mem['known']))
    await k.admin(cmd='opt', k='warm', v='all'); await k.until("s.phase !== 'mg_results'", 20); await round_of('mash')
    k.check('with warm-ups set to every time, it warms up again', await k.until("s.phase === 'mg_intro' && s.mg.lobby", 14)); await k.admin(cmd='opt', k='warm', v='new')
    await k.done()
run(main, 'footage1')
