# How to play (js/howto.js, js/tv_teach.js, the teach part of js/game.js), from the fourth playtest.
#   cards     every minigame has one, the words are short enough to read, and every button named on a card is a button that
#             the game really has
#   lessons   each game's lesson comes up, the crew plays it on the TV, nothing overlaps on the TV or two phones, and
#             the warm-up after it starts clean
#   board     the lesson for somebody new, one turn each every round in the same order, a missed turn that says so
# usage: python3 test/teach.py            cards and board
#        GAMES=all python3 test/teach.py  and every lesson (about 15 minutes), or GAMES=hit,fingers
import asyncio, os, re, json
import kit
G = os.environ.get('GAMES', 'fingers,hit,bumper,colors,getaway,quip')
CARDS = """async () => { const h = await import('/js/howto.js' + window.__v), out = []; const all = window.__games || [];
  const m = await import('/js/minigames.js' + window.__v); return m.MINIGAMES.map((g) => ({ id: g.id, name: g.name, big: !!g.big, min: g.min || 1, format: typeof g.format === 'function' ? '' : g.format || '', off: false, card: h.TEACH[g.id] || null })); }"""
PICS = ['stick', 'drag', 'tap', 'look', 'win', 'no']
async def main(p, k):
    tv = await k.tv_page(p, '1', extra='&nomenu=1&stage=1'); ver = await tv.evaluate("(document.querySelector('script[type=module]').src.match(/\\?v=\\d+/) || [''])[0]"); await tv.evaluate(f"window.__v = '{ver}'")
    games = await tv.evaluate(CARDS); bad = [g['id'] for g in games if not g['card']]; k.check('every minigame has a card', not bad, bad)
    src = ''.join(open(f'js/{f}').read() for f in os.listdir('js') if f.endswith('.js') and f != 'howto.js'); long = []; ghost = []
    for g in games:
        c = g['card']; cards = [c['roles']['solo'], c['roles']['all']] if 'roles' in c else [c]
        if g['format'] == 'solo' and len(cards) != 2: k.check(f'{g["id"]} is one against everybody, so it has two cards', False)
        for q in cards:
            if len(q['goal']) > 44: long.append((g['id'], q['goal']))
            if not 1 <= len(q['steps']) <= 3: long.append((g['id'], 'steps'))
            for pic, text in q['steps']:
                if len(text) > 62: long.append((g['id'], text))
                if pic not in PICS and not re.search(r"['\"`]" + re.escape(pic) + r"['\"`]", src): ghost.append((g['id'], pic))
    k.check('goals and steps are short', not long, long[:6]); k.check('every button on a card exists', not ghost, ghost)
    # ---- the board: a real first show with two new people and two seat fillers
    phs = await k.join(2)
    for _ in range(2): await k.admin(cmd='addbot')
    await k.admin(cmd='opt', k='turn', v=20); await k.admin(cmd='start', turns=5)
    k.check('somebody new gets the board lesson', await k.until('s.lesson && s.lesson.k === 0', 15)); await tv.wait_for_timeout(700); await k.shot(tv, 'lesson1'); await k.layout('lesson, first picture', phs)
    k.check('it ends with all four pictures up', await k.until('s.lesson && s.lesson.k === 3', 40)); await tv.wait_for_timeout(700); await k.shot(tv, 'lesson4'); await k.layout('lesson, all of it', phs)
    k.check('phones show the same thing', 'MOST SOUP WINS' in await k.text(phs[0]) and 'MINIGAMES PAY' in await k.text(phs[1])); vip = phs[0]
    await k.until("s.phase === 'board'", 25); order = await k.until('s.b.order.length === 4 && s.b.order.join()', 10)
    k.check('the turn order is the scoreboard, top to bottom', order == await k.st("s.players.map((p) => p.id).join()"))
    # nobody touches their phone: both people time out, and the show says so
    late = await k.until("(s.b.log || []).find((q) => q.how === 'clock')", 170); k.check('a turn the clock played is written down', bool(late), late)
    sign = await k.until('s.sign && s.sign.title', 60); k.check('landing puts up a sign', bool(sign), sign); await tv.wait_for_timeout(350); await k.shot(tv, 'sign'); await k.layout('sign')
    if G == 'none': return await k.done()
    await k.admin(cmd='lobby'); await tv.wait_for_timeout(600)
    # ---- lessons
    for i, g in enumerate([q['id'] for q in games] if G == 'all' else G.split(',')):
        need = next(q for q in games if q['id'] == g); await k.admin(cmd='forget'); n0 = len(k.errs); await k.admin(cmd='arcade', id=g, bots=max(0, 4 - 2, need['min'] - 2))
        if not await k.until('s.mg && s.mg.teach', 15): k.check(f'{g}: lesson', False, 'never came up'); await k.admin(cmd='arcadestop'); await tv.wait_for_timeout(1500); continue
        await tv.wait_for_timeout(2300); seats = [q for q in phs if 'GOT IT' in await k.text(q)]; await k.shot(tv, f'{g}_1'); await k.layout(f'{g} goal', seats)
        demo = await k.until('s.mg && s.mg.teach && s.mg.teach.step >= 0 && (s.mg.demo ? 1 : 2)', 15); await tv.wait_for_timeout(1200)
        small = g in ('quip', 'greed', 'janken', 'hotsoup', 'favorite', 'boxes', 'trapdoor', 'rigged'); k.check(f'{g}: the crew shows it', demo == (2 if small else 1), demo)
        await k.until('s.mg && s.mg.teach && s.mg.teach.step >= s.mg.teach.cards.reduce((a, c) => a + c.steps.length, 0) - 1', 30); await tv.wait_for_timeout(500); await k.shot(tv, f'{g}_2'); await k.shot(phs[i % 2], f'{g}_ph'); await k.layout(f'{g} steps', seats)
        for q in seats: await k.tap(q, 'GOT IT')
        ok = await k.until("s.mg && s.mg.lobby && !s.mg.teach && !s.mg.demo && s.mg.pids.every((id) => s.players.some((p) => p.id === id)) && !s.players.some((p) => p.id.startsWith('crew'))", 12); await tv.wait_for_timeout(1500); await k.shot(tv, f'{g}_3')
        k.check(f'{g}: then the warm-up, clean', bool(ok) and len(k.errs) == n0, '; '.join(k.errs[n0:n0 + 2])[:300]); await k.layout(f'{g} warm-up')
        await k.admin(cmd='arcadestop'); await tv.wait_for_timeout(900)
    await k.done()
kit.run(main, 'teach')
