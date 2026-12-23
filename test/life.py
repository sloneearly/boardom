# The people on the board who are not playing (js/tv_life.js): the crowd, Zimblort's table, the Bank, the sign, the Intern and
# the heist. Puts each one on by hand, checks it runs to its end, that none of it touches the game, and takes pictures.
# usage: python3 test/life.py [W] [H]     pictures go to /tmp/life_test
import os, re, sys
from kit import run
W, H = int(sys.argv[1]) if len(sys.argv) > 1 else 1280, int(sys.argv[2]) if len(sys.argv) > 2 else 720
SRC = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../js/tv_life.js')).read()
async def main(p, k):
    tv = await k.tv_page(p, '1', (W, H), '&nomenu=1'); life = lambda js: tv.evaluate(f'(() => {{ const L = window.__life; return {js}; }})()')
    # bots only: a phone page would open in front of the TV and slow it to a crawl
    for _ in range(4): await tv.keyboard.press('b')
    await tv.keyboard.press('c'); await tv.wait_for_timeout(300); await tv.keyboard.press('Enter') # calm mode: the camera shows the whole floor
    k.check('the board comes up', await k.until("s.phase === 'board'", 40)); await tv.wait_for_timeout(2500)
    k.check('it only reads the game, never writes to it', not re.search(r"\bS\.[\w.\[\]]+\s*(=[^=>]|\+=|-=|\+\+|--)", SRC) and re.findall(r"import (.*?) from './game.js", SRC) == ['{ opts }'])
    k.check('eight in the crowd, none on a space', await life("L.crowd.length === 8 && L.crowd.every((c) => c.y < 0 || c.y > 590 || c.x < 20 || c.x > 980)"))
    await life("L.heist(true)"); seen = set()
    for i in range(250):
        j = await life("L.job() && { stage: L.job().stage, d: L.job().d, pat: L.job().pat }")
        if not j or j['stage'] in seen and j['stage'] == 'escort': break
        if j['stage'] not in seen: seen.add(j['stage']); await tv.wait_for_timeout(500); await k.shot(tv, 'heist_' + j['stage'])
        await tv.wait_for_timeout(200)
    k.check('PAT catches the thief', {'sneak', 'run', 'tackle', 'escort'} <= seen, sorted(seen))
    await life("L.heist(false)"); await life("(L.job().d = L.job().r.len - 300, L.job().pat = L.job().d - 60, L.job().stage = 'run')")
    k.check('or the thief gets away', await k.until("window.__life.job() && window.__life.job().stage === 'away'", 40)); await k.shot(tv, 'heist_away')
    for load in ['boxes', 'paper', 'coffee']:
        await life(f"(L.begin('intern'), L.job().load = '{load}', L.job().stop = 420)"); ok = await k.until("window.__life.job() && window.__life.job().panic > 0.3", 40); await k.shot(tv, 'intern_' + load); k.check(f'the Intern runs and panics: {load}', ok)
    await life("L.flip('LOSE')"); await tv.wait_for_timeout(900); k.check('the sign slips to LOSE BIG', await life("L.sign.word") == 'LOSE'); await life("L.begin('sign')")
    await k.until("window.__life.job() && window.__life.job().at > 1.2", 40); await k.shot(tv, 'sign_fix')
    k.check('the Intern hits it back to WIN BIG', await k.until("window.__life.sign.word === 'WIN'", 40)); await k.shot(tv, 'sign_win')
    await life("(L.game.seats[2].chips = 0, L.game.t = 7.1)"); await tv.wait_for_timeout(500); await k.shot(tv, 'table_trapdoor')
    k.check('somebody new sits down after the trapdoor', await k.until("window.__life.game.seats[2].chips > 0 && window.__life.game.seats[2].rise >= 1", 40)); await k.shot(tv, 'table_new')
    await k.until("window.__state().b.bank >= 0", 1); await tv.evaluate("window.__state().b.bank += 30"); await tv.wait_for_timeout(500); await k.shot(tv, 'bank_paid')
    k.check('coins fly to the Bank when the pot grows', await life("L.vault.fly.length > 0 || L.vault.bump > 0 || L.vault.was >= 30"))
    await k.layout('board')
    await k.done()
run(main, 'life_test')
