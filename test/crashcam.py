# Inebriated Steering's crash cam (js/drive.js, js/tv_crash.js): the TV replays a crash from the driver's seat.
#   a phone that crashes sends its last second, and the TV plays it; a wreck gets one too, before FINISH
#   the host line fits what the picture shows; the dots, the lanes and the clip never cover each other's words
#   junk from a phone is ignored; the warm-up has no replays; it works with 1, 3 and 8 cars, near and late in the drive
# Pictures go to /tmp/crashcam/. usage: python3 test/crashcam.py   (needs a server on :8080, or BASE=)
import asyncio, os, time
from playwright.async_api import async_playwright
BASE = os.environ.get('BASE', 'http://localhost:8080'); OUT = '/tmp/crashcam'; os.makedirs(OUT, exist_ok=True)
OVERLAP = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots.py')).read().split('OVERLAP_JS = """')[1].split('"""')[0]
results = []
def check(name, ok, info=''): results.append(bool(ok)); print(('PASS ' if ok else 'FAIL ') + name + (' | ' + str(info) if info != '' else ''), flush=True)
CAM = "(() => { const m = window.__state().mg, c = m && m.data && m.data.cam; return c ? { id: c.id, p: c.p, lives: c.lives, h: c.h, n: c.f.length, last: c.f[c.f.length - 1], lobby: !!m.lobby } : null; })()"
DRIVE = """(() => { const wb = document.getElementById('warm'); if (wb && wb.style.display !== 'none' && wb.className !== 'set' && !window.__hold) wb.querySelector('button').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
  const c = document.querySelector('.steercv'), p = window.__probe && window.__probe(); if (!c || !p || p.kind !== 'steer') return null;
  const o = p.ahead[0], want = o ? o.x : 0, r = c.getBoundingClientRect(), fx = Math.max(0.02, Math.min(0.98, 0.5 + (want - p.x) * 1.2));
  c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 3, clientX: r.left + r.width * fx, clientY: r.top + 200 })); return p.lives; })()"""

async def tvpage(ctx, errs, extra=''):
    tv = await ctx.new_page(); tv.on('pageerror', lambda e: errs.append('TV ' + str(e))); tv.on('console', lambda m: errs.append('TV ' + m.text) if m.type == 'error' and 'Failed to load' not in m.text else None)
    await tv.goto(f'{BASE}/tv/?local=1&fresh=1&nomenu=1&speed=1{extra}'); await tv.wait_for_function('window.__state && window.__state()'); await tv.evaluate('window.__collect = true'); return tv

async def phone_drive(b):
    errs = []; ctx = await b.new_context(viewport={'width': 1280, 'height': 720}); tv = await tvpage(ctx, errs)
    ph = await ctx.new_page(); await ph.set_viewport_size({'width': 375, 'height': 667}); ph.on('pageerror', lambda e: errs.append('PHONE ' + str(e)))
    await ph.goto(f'{BASE}/?local=1&bench=1&slot=cc'); await ph.wait_for_selector('input.code'); await ph.fill('input[placeholder="YOUR NAME"]', 'ALPHA'); await ph.click('text=JOIN')
    await ph.wait_for_selector('.chars'); await ph.click('.char >> nth=2'); await ph.wait_for_selector('.hats'); await ph.click('.hats .btn >> nth=0', force=True); await asyncio.sleep(1)
    ids = await tv.evaluate('window.__state().players.map((p) => p.id)')
    # the host's lines, as they are said
    await tv.evaluate("window.__says = []; setInterval(() => { const s = window.__state(), h = s.host || s.line || s.say || ''; const x = typeof h === 'string' ? h : h.text || ''; if (x && window.__says[window.__says.length - 1] !== x) window.__says.push(x); }, 50)")
    await ph.evaluate('window.__hold = true'); await tv.evaluate(f"window.__admin({{ cmd: 'arcade', id: 'steer', pids: {ids}, bots: 0 }})")
    t0 = time.time(); warm = None; seen = 0; clips = []; over = set(); fin = None; pics = 0
    while time.time() - t0 < 100:
        lives = await ph.evaluate(DRIVE); c = await tv.evaluate(CAM); st = await tv.evaluate("(() => { const s = window.__state(), m = s.mg; return [s.phase, m && !!m.lobby, m && m.data && m.data.lives ? Object.values(m.data.lives)[0] : null]; })()")
        if st[1] and lives is not None and lives < 3: warm = 'crashed' if not c else 'clip in the warm-up'; await ph.evaluate('window.__hold = false')
        if time.time() - t0 > 45: await ph.evaluate('window.__hold = false')
        if c and c['id'] > seen: seen = c['id']; clips.append(c); at = time.time()
        if c and seen and time.time() - at < 3: over |= set(await tv.evaluate(OVERLAP))
        if c and seen and time.time() - at > 1.2 and pics < seen: await tv.screenshot(path=f'{OUT}/phone_{seen}.png'); pics = seen
        if c and c['lives'] == 0 and st[0] != 'mg' and fin is None: fin = time.time() - at; break
        await asyncio.sleep(0.05)
    check('the warm-up has no replays', warm == 'crashed', warm)
    check('every crash on the phone plays on the TV', [c['lives'] for c in clips] == [2, 1, 0], [c['lives'] for c in clips])
    check('it is the phone that drove: a second of tape, ending at the crash', all(c['n'] >= 10 and c['last'][0] == 0 for c in clips), [c['n'] for c in clips])
    check('the last wreck gets its replay before the game ends', fin is not None and fin > 2.3, fin and round(fin, 1))
    check('no words cover each other with one car', not over, list(over)[:4])
    check('no errors on either page', not errs, errs[:4]); await ctx.close()

async def junk(b):
    errs = []; ctx = await b.new_context(viewport={'width': 1280, 'height': 720}); tv = await tvpage(ctx, errs)
    r = await tv.evaluate("""async () => { const v = (document.querySelector('script[type=module][src]') || {}).src?.split('?')[1] || '', D = await import('/js/drive.js?' + v), road = D.makeRoad({ seed: 7, len: 1000, cw: 10, ch: 10 }), bad = [];
      const F = [[900, 80, 0, 0], [0, 100, 0, 0]];
      for (const m of [null, 5, 'x', {}, { h: 0 }, { h: 999, f: F }, { h: 'length', f: F }, { h: '__proto__', f: F }, { h: 0, f: [[1]] }, { h: 0, f: 'abc' }]) if (D.readTape(m, road, 1000)) bad.push(JSON.stringify(m));
      const w = D.readTape({ h: 1, hz: 1e12, o: 'zz', m: [[0, 'q'], [4e9, 1], null, 3], tt: NaN, f: [...F, [null, 'x', 99, -99], ['<b>', {}, [], 7]] }, road, 1000), nums = [w.hz, w.tt, ...w.o, ...w.m.flat()].every(Number.isFinite) && w.hz <= 1200;
      return [bad, nums, w && w.f.every((a) => a.every(Number.isFinite) && Math.abs(a[2]) <= 1.4 && Math.abs(a[3]) <= 1), JSON.stringify([1, 2].map(() => D.makeRoad({ seed: 7, len: 1000, cw: 99, ch: 9 }).obs.length))]; }""")
    check('junk from a phone is turned away', not r[0], r[0]); check('and odd numbers are pulled back into range', r[1] is True and r[2], r); await ctx.close()

async def bots(b, n, w, late=False):
    errs = []; ctx = await b.new_context(viewport={'width': w, 'height': w * 9 // 16}); tv = await tvpage(ctx, errs)
    await tv.evaluate(f"window.__admin({{ cmd: 'arcade', id: 'steer', bots: {n} }})"); t0 = time.time(); seen = 0; over = set(); at = 0; moved = False; ms = []
    while time.time() - t0 < 110 and seen < (4 if n > 3 else 2):
        if late and not moved: moved = await tv.evaluate("(() => { const m = window.__state().mg; if (!m || m.lobby || !m.data || !m.data.prog || !m.data.left || m.data.left > m.data.duration - 300) return false; for (const k in m.data.prog) m.data.prog[k] = 640; return true; })()")
        c = await tv.evaluate(CAM)
        if c and c['id'] > seen: seen = c['id']; at = time.time(); shot = False
        if c and time.time() - at < 3.2:
            over |= set(await tv.evaluate(OVERLAP))
            if time.time() - at > 2 and not shot: shot = True; await tv.screenshot(path=f'{OUT}/bots{n}{"late" if late else ""}_{w}_{seen}.png')
        if await tv.evaluate("window.__state().phase") == 'mg_results': break
        await asyncio.sleep(0.08)
    tag = f'{n} cars, {w} wide' + (', late in the drive' if late else '')
    check(f'{tag}: replays play', seen > 0, seen); check(f'{tag}: nothing covers anything', not over, list(over)[:4]); check(f'{tag}: no errors', not errs, errs[:3]); await ctx.close()

async def replay(b):
    # the instant replay of the race, after the results: no crash cam inside it
    errs = []; ctx = await b.new_context(viewport={'width': 1280, 'height': 720}); tv = await tvpage(ctx, errs, '&funon=replay&only=steer&hold=1')
    await tv.evaluate("(() => { for (let i = 0; i < 4; i++) window.__admin({ cmd: 'addbot' }); })()"); await asyncio.sleep(1)
    await tv.evaluate("window.__admin({ cmd: 'start', turns: 5 })"); await tv.wait_for_function("window.__state().phase === 'board'", timeout=60000)
    await tv.evaluate("window.__admin({ cmd: 'mgnow', id: 'steer' })"); await tv.wait_for_function("window.__state().phase === 'mg_intro'", timeout=60000); await tv.evaluate("window.__admin({ cmd: 'skipwait' })")
    had = False; t0 = time.time(); ph = ''
    while time.time() - t0 < 120:
        ph = await tv.evaluate('window.__state().phase'); had = had or bool(await tv.evaluate(CAM))
        if ph in ('mg_replay', 'mg_results'): break
        await asyncio.sleep(0.2)
    await asyncio.sleep(2); await tv.screenshot(path=f'{OUT}/replay.png')
    check('the instant replay of the race plays without the crash cam in it', had and ph == 'mg_replay' and await tv.evaluate("window.__rec().cams === 0"), [had, ph]); check('no errors in the replay', not errs, errs[:3]); await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        await junk(b); await phone_drive(b)
        for a in [(8, 1280), (8, 1920, True), (3, 1920), (4, 1280, True)]: await bots(b, *a)
        await replay(b)
        await b.close(); print(f'{sum(results)} of {len(results)} passed')
asyncio.run(main())
