# Does anybody ever lose a turn? (Fourth playtest: somebody thought theirs was skipped.)
#   a whole show with bots, then one with people whose phones reload in the middle of their turn, go to sleep, and come back:
#   every round, everybody in the room moves exactly once, in the same order, and the ones the dice played for are marked
# usage: python3 test/turns.py [shows]
import asyncio, sys
import kit
SHOWS = int(sys.argv[1]) if len(sys.argv) > 1 else 2
def judge(k, label, log, names, rounds):
    bad = [f'round {r}: {[q["name"] for q in log if q["t"] == r]}' for r in range(1, rounds + 1) if [q['name'] for q in log if q['t'] == r] != names]
    k.check(f'{label}: everybody moves once a round, in order', not bad, bad[:3] if bad else f'{len(log)} turns')
async def main(p, k):
    tv = await k.tv_page(p, '0.04', extra='&nomenu=1')
    for n in range(SHOWS):
        for _ in range(4 + n * 2): await k.admin(cmd='addbot')
        await k.admin(cmd='start', turns=5); await k.until('s.b.order.length > 0', 30); names = await k.st('s.players.map((q) => q.name)')
        done = await k.until("['awards', 'silly', 'end'].includes(s.phase)", 240, 0.3); k.check(f'show {n + 1} got to the end', bool(done)); judge(k, f'show {n + 1}, {len(names)} bots', await k.st('s.b.log'), names, 5)
        await k.admin(cmd='lobby'); await tv.wait_for_timeout(400); await k.admin(cmd='forget')
        for q in await k.st('s.players.map((q) => q.id)'): await k.admin(cmd='kick', pid=q)
        await tv.wait_for_timeout(300)
    # people: one reloads during their own turn, one is gone for good, one just plays
    phs = await k.join(3); await k.admin(cmd='opt', k='turn', v=20); await k.admin(cmd='forget'); await k.admin(cmd='start', turns=5); await k.until('s.b.order.length > 0', 30); names = await k.st('s.players.map((q) => q.name)')
    await k.until('s.menu && s.menu.pid', 30); await phs[2].close(); reloaded = 0
    for _ in range(900):
        s = await k.st("[s.phase, s.menu ? s.players.find((q) => q.id === s.menu.pid).name : '', s.turn]")
        if s[0] in ('awards', 'silly', 'end'): break
        if s[1] == 'SLONE' and reloaded < 2: reloaded += 1; await phs[0].reload()
        elif s[1] == 'ANDREA': await k.tap(phs[1], 'ROLL')
        if s[0].startswith('mg'): await k.admin(cmd='skipwait')
        await tv.wait_for_timeout(120)
    log = await k.st('s.b.log'); judge(k, 'phones that reload and drop', log, names, 5); print('   ', [(q['t'], q['name'], q['roll'], q['how']) for q in log])
    k.check('the phone that left is marked, every round after', all(q['how'] == 'asleep' for q in log if q['name'] == 'ERIC' and q['t'] > 1), ''); k.check('nobody was marked as broken', not [q for q in log if q['how'] == 'broke'])
    await k.done()
kit.run(main, 'turns')
