# Layout test. Plays every screen with 8 players (2 real phone pages + 6 bots), screenshots
# the TV and both phones, and checks that no text overlaps other text or a character.
# usage: python3 test/shots.py OUTDIR TVW TVH [speed]
import asyncio, sys, time, os, json, hashlib
from playwright.async_api import async_playwright
OUT, TVW, TVH = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
SPEED = sys.argv[4] if len(sys.argv) > 4 else '0.3'
BASE = __import__('os').environ.get('BASE', 'http://localhost:8080')
os.makedirs(OUT, exist_ok=True)
GAMES = ['mash', 'waiting', 'quickdraw', 'boxes', 'greed', 'quip', 'janken', 'math', 'swat', 'stools', 'tug', 'copy', 'colors', 'stack', 'hotsoup', 'favorite', 'trapdoor', 'rigged', 'landing', 'orderup', 'steer', 'ops', 'bumper', 'paint', 'derby', 'flood', 'ball', 'cycles', 'putt', 'heist', 'ctf', 'props', 'intern', 'lava', 'pyro', 'standoff', 'ghost', 'charts', 'cops', 'tanks', 'extras', 'balloons', 'rally', 'swords', 'fix', 'market', 'alley', 'papz', 'tram', 'turn', 'pies', 'storm', 'demo', 'quiz', 'mecha', 'moon', 'cater', 'dogs', 'band', 'safe', 'makeup', 'climb', 'fish', 'air', 'crash', 'hit', 'tour', 'shop', 'room', 'crew', 'dolly', 'monster', 'fingers', 'quiet', 'rat', 'chairs', 'getaway', 'sets']
if os.environ.get('GAMES'): GAMES = os.environ['GAMES'].split(',')

OVERLAP_JS = """(() => {
  const bs = window.__boxes || [], out = [];
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
    const a = bs[i], b = bs[j];
    if (a.kind === 'gfx' && b.kind === 'gfx') continue;
    const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
    if (ox > 2 && oy > 2) out.push(`[${a.kind}] "${a.label}" x [${b.kind}] "${b.label}" (${Math.round(ox)}x${Math.round(oy)})`);
  }
  for (const a of bs) if (a.kind === 'text' && (a.x0 < 2 || a.y0 < 0 || a.x1 > 1278 || a.y1 > 720)) out.push(`[offscreen] "${a.label}"`);
  return out;
})()"""
PHONE_JS = """(() => {
  const out = [], W = innerWidth, H = innerHeight, main = document.getElementById('main');
  const els = [...main.querySelectorAll('button, p, h1, h2, input, textarea, canvas, .big-num, .hole'), ...document.querySelectorAll('#hdr > *, #warm > *, #deals button, #deals p, #deals h2, #offer > *, #offer button')].filter(e => e.offsetParent !== null);
  for (const e of els) {
    const r = e.getBoundingClientRect();
    if (r.left < -0.5 || r.right > W + 0.5) out.push('off the side: ' + e.textContent.slice(0, 30));
    if (e.scrollWidth > e.clientWidth + 1 && !e.matches('.name')) out.push('text cut off: ' + e.textContent.slice(0, 30));
  }
  const kids = [...main.children].filter(e => e.offsetParent !== null);
  // a list that scrolls inside the page (the free play list) clips what is in it: only the part you can see counts
  const seen = (e) => { let r = e.getBoundingClientRect(), x0 = r.left, y0 = r.top, x1 = r.right, y1 = r.bottom;
    for (let q = e.parentElement; q && q !== main; q = q.parentElement) { const o = getComputedStyle(q).overflowY; if (o === 'auto' || o === 'scroll') { const c = q.getBoundingClientRect(); x0 = Math.max(x0, c.left); y0 = Math.max(y0, c.top); x1 = Math.min(x1, c.right); y1 = Math.min(y1, c.bottom); } }
    return { left: x0, top: y0, right: x1, bottom: y1 }; };
  const leaf = [...main.querySelectorAll('button, p, h1, h2, input, textarea, canvas, .big-num')].filter(e => e.offsetParent !== null).filter(e => { const r = seen(e); return r.right - r.left > 1 && r.bottom - r.top > 1; });
  for (let i = 0; i < leaf.length; i++) for (let j = i + 1; j < leaf.length; j++) {
    if (leaf[i].contains(leaf[j]) || leaf[j].contains(leaf[i])) continue;
    const a = seen(leaf[i]), b = seen(leaf[j]);
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) out.push('overlap: ' + leaf[i].textContent.slice(0, 20) + ' / ' + leaf[j].textContent.slice(0, 20));
  }
  if (main.scrollHeight > main.clientHeight + 1) out.push('needs scrolling: ' + (main.scrollHeight - main.clientHeight) + 'px');
  return out;
})()"""
ACT_JS = """(() => {
  const m = document.getElementById('main');
  // warm-up: play for a moment, then tap READY on the bar under the header
  const wb = document.getElementById('warm');
  if (wb && wb.style.display !== 'none' && wb.className !== 'set' && Math.random() < 0.08) { wb.querySelector('button').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); return 'ready'; }
  const ta = m.querySelector('textarea');
  if (ta && !ta.value) { ta.value = 'a suspiciously long answer about soup and wet socks, okay?!'; ta.dispatchEvent(new Event('input')); return 'typed'; }
  const holes = [...m.querySelectorAll('.hole')].filter(h => h.dataset.kind === 'z');
  const bs = [...m.querySelectorAll('button:not(:disabled)')].filter(b => !/Change blob|Change outfit|BOT|different code|QUICK|NORMAL|LONG|PLAY AGAIN|WAIT\\.\\.\\.|MENU|BLOB|Blob|Outfit|Sound|SOUND|LOBBY|WATCH/.test(b.textContent) && !b.closest('.heckles') && !b.closest('.shoutrow') && !b.closest('.chips'));
  const cv = m.querySelector('.stackcv');
  const sc = m.querySelector('.steercv');
  if (sc) { const r = sc.getBoundingClientRect(); sc.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: r.left + r.width * (0.35 + Math.random() * 0.3), buttons: 1 })); return 'steer'; }
  const oc = m.querySelector('.opscv');
  if (oc) { const r = oc.getBoundingClientRect(); for (const [id, fx] of [[11, 0.25], [12, 0.75]]) { oc.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: id, clientX: r.left + r.width * fx, clientY: r.top + r.height * 0.8 })); oc.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: id, clientX: r.left + r.width * fx + (Math.random() - 0.5) * 80, clientY: r.top + r.height * 0.8 - 40 })); } return 'ops'; }
  const dc = m.querySelector('.dicecv');
  const t = holes[0] || cv || dc || bs[Math.floor(Math.random() * bs.length)];
  if (t) t.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
  return t ? 'tap' : '';
})()"""

class Problems(list): # said as soon as it is found, so a run that is cut short still tells what it saw
    def append(self, x):
        if x not in self: print('  ', x, flush=True)
        super().append(x)
    def extend(self, xs): [self.append(x) for x in xs]
problems = Problems()
shots = 0
async def main():
    global shots
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctxt = await b.new_context(viewport={'width': TVW, 'height': TVH})
        tv = await ctxt.new_page()
        errs = []
        tv.on('pageerror', lambda e: errs.append('TV ' + str(e)))
        await tv.add_init_script('window.__collect = true')
        await tv.goto(f'{BASE}/tv/?local=1&speed={SPEED}&fresh=1')
        await tv.wait_for_function('window.__state && window.__state()')
        phones = []
        for i, (w, h, name) in enumerate([(375, 667, 'MAXIMILLIAN1'), (412, 915, 'BARTHOLOMEW2')]):
            c2 = ctxt  # same context so BroadcastChannel reaches the TV
            ph = await c2.new_page(); await ph.set_viewport_size({'width': w, 'height': h})
            ph.on('pageerror', lambda e: errs.append('PHONE ' + str(e)))
            phones.append((ph, f'{w}x{h}', name, i))

        seen_tv = set(); seen_ph = set()
        async def snap_tv(label, force=False):
            global shots
            ov = await tv.evaluate(OVERLAP_JS)
            for o in ov: problems.append(f'TV {label}: {o}')
            if label in seen_tv and not force and not ov: return
            seen_tv.add(label)
            await tv.screenshot(path=f'{OUT}/tv_{len(seen_tv):03d}_{label}.png'); shots += 1
        async def snap_ph(ph, size, label):
            global shots
            iss = await ph.evaluate(PHONE_JS)
            if iss: await asyncio.sleep(0.35); iss = await ph.evaluate(PHONE_JS) # screens slide in. Only what is still wrong once they have settled counts
            for o in iss: problems.append(f'PHONE {size} {label}: {o}')
            key = size + label
            if key in seen_ph and not iss: return
            seen_ph.add(key)
            await ph.screenshot(path=f'{OUT}/ph_{size}_{len(seen_ph):03d}_{label}.png'); shots += 1
        async def ph_label(ph):
            return await ph.evaluate("(() => { const m = document.getElementById('main'); const b = m.querySelector('.big, h2, h1, p'); const kind = m.querySelector('.whack') ? 'whack' : m.querySelector('.dicecv') ? 'dice' : m.querySelector('.steercv') ? 'steer' : m.querySelector('.opscv') ? 'ops' : m.querySelector('.how') ? 'ready' : m.querySelector('h1') ? 'bigword' : m.querySelector('.pads') ? 'pads' : m.querySelector('.stackcv') ? 'stack' : m.querySelector('textarea') ? 'text' : m.querySelector('.chars') ? 'pickchar' : m.querySelector('.grid') ? 'grid' + m.querySelectorAll('.grid button').length : m.querySelector('.list') ? 'list' : m.querySelector('.heckles') ? 'wait' : m.querySelector('.big') ? 'big' : 'misc'; return kind + '_' + (b ? b.textContent : '').replace(/[^A-Za-z]/g, '').slice(0, 14); })()")

        await asyncio.sleep(0.6); await snap_tv('lobby_empty')
        # join through the real form
        for ph, size, name, i in phones:
            await ph.goto(f'{BASE}/?local=1&slot=t{i}{TVW}_')
            await ph.wait_for_selector('input.code'); await snap_ph(ph, size, 'join')
            await ph.fill('input[placeholder="YOUR NAME"]', name); await ph.click('text=JOIN')
            await ph.wait_for_selector('.chars'); await snap_ph(ph, size, 'pickchar')
            await ph.click(f'.char >> nth={i + 1}'); await ph.wait_for_selector('.hats'); await snap_ph(ph, size, 'outfit'); await ph.click(f'.hats .btn >> nth={i + 2}')
            await asyncio.sleep(0.4)
        await snap_ph(phones[0][0], phones[0][1], 'vip'); await snap_ph(phones[1][0], phones[1][1], 'lobbywait')
        await snap_tv('lobby_two')
        for _ in range(6): await tv.keyboard.press('b')
        await asyncio.sleep(0.5); await snap_tv('lobby_full'); await snap_ph(phones[0][0], phones[0][1], 'vip_full')
        await tv.keyboard.press('p'); await asyncio.sleep(0.3); await snap_tv('pin'); await tv.keyboard.press('p')
        await phones[0][0].click('button:has-text("LONG")')

        async def pump(seconds, label_prefix, until=None):
            t0 = time.time(); heckled = False
            while time.time() - t0 < seconds:
                s = await tv.evaluate("(() => { const s = window.__state(); const d = s.mg && s.mg.data || {}; return { phase: s.phase, mg: s.mg && s.mg.id, sub: [d.state, d.stage, d.revealed ? 'rev' : '', d.round, d.q, d.zthrow ? 'thrown' : '', (d.open || []).length || '', d.answer != null ? 'ans' : '', d.boom ? 'boom' : '', d.winner != null ? 'win' : '', (d.out || []).length || '', (d.dropped || []).length || '', s.mg && s.mg.practice ? 'prac' : '', s.junction ? 'junc' : '', s.wheel ? 'wheel' : '', s.mg && s.mg.finished ? 'fin' : '', s.mg && s.mg.paid ? 'paid' : '', s.mg && s.mg.countdown != null ? 'cd' : ''].join('-'), cur: s.cur, dice: s.diceSpin, say: s.sayId, paused: s.paused }; })()")
                lab = f"{label_prefix}{s['phase']}_{s['mg'] or ''}_{s['sub']}".replace('--', '-').strip('-_')
                await snap_tv(lab)
                for ph, size, name, i in phones:
                    pl = await ph_label(ph)
                    await snap_ph(ph, size, pl)
                    if ('wait' in pl or 'bigword' in pl) and not heckled and s['phase'] in ('board', 'mg') and await ph.evaluate("!!document.querySelector('.heckles button')"):
                        await ph.evaluate("(() => { const i = document.querySelector('input.shout'); i.value = 'WWWWWWWWWW'; document.querySelector('.shoutrow button').dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, cancelable: true})); })()"); heckled = True
                        await asyncio.sleep(0.25); await snap_tv('heckle', True)
                    await ph.evaluate(ACT_JS)
                if until and until(s): return s
                await asyncio.sleep(0.12)
            return None

        await pump(160, '', until=lambda s: s['phase'] == 'board' and s['cur'] >= 1)
        # pause overlay
        await tv.keyboard.press(' '); await asyncio.sleep(0.4); await snap_tv('paused', True); await snap_ph(phones[0][0], phones[0][1], 'paused')
        await tv.keyboard.press(' ')
        # the back room on both phones: the menu, every kind of deal, and an offer arriving
        ids0 = await tv.evaluate('window.__state().players.map(p => p.id)')
        for pid in ids0: await tv.evaluate(f"window.__admin({{cmd:'set', pid:'{pid}', coins: 60, dirty: 9}})")
        await asyncio.sleep(0.4)
        TAPD = "(sel) => { const b = [...document.querySelectorAll(sel)].filter(x => x.offsetParent !== null); const t = b[Math.min(b.length - 1, 1)] || b[0]; if (t) t.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); return !!t; }"
        for ph, size, name, i in phones:
            if not await ph.evaluate("document.getElementById('dealsBtn').style.display !== 'none'"): problems.append(f'PHONE {size}: no DEALS button on the board'); continue
            for kind in range(4):
                await ph.evaluate(TAPD, '#dealsBtn'); await asyncio.sleep(0.2); await snap_ph(ph, size, 'deals_menu')
                await ph.evaluate(f"document.querySelectorAll('#deals .list .btn')[{kind}].dispatchEvent(new PointerEvent('pointerdown', {{ bubbles: true, cancelable: true }}))"); await asyncio.sleep(0.2); await snap_ph(ph, size, f'deals_{kind}_a')
                for step in 'bcd':
                    if not await ph.evaluate("document.getElementById('deals').style.display !== 'none'"): break
                    await ph.evaluate(TAPD, '#deals .grid .btn, #deals .list .btn'); await asyncio.sleep(0.2); await snap_ph(ph, size, f'deals_{kind}_{step}')
                if await ph.evaluate("document.getElementById('deals').style.display !== 'none'"): await ph.evaluate(TAPD, '#dealsBtn')
                await asyncio.sleep(0.3); await snap_ph(ph, size, f'deals_{kind}_sent')
        # one phone offers the other a side bet, so the offer strip gets checked too
        await asyncio.sleep(1.0)
        for ph, size, name, i in phones:
            if await ph.evaluate("document.getElementById('offer').style.display !== 'none'"): await snap_ph(ph, size, 'offer'); await ph.evaluate(TAPD, '#offer button')
        # long names everywhere
        ids = await tv.evaluate('window.__state().players.map(p => p.id)')
        for k, pid in enumerate(ids): await tv.evaluate(f"window.__admin({{cmd:'set', pid:'{pid}', name:'WWWWWWWWWW{k:02d}', coins: 888, soups: 88}})")
        for g in GAMES:
            await tv.evaluate(f"window.__admin({{cmd:'mgnow', id:'{g}'}})")
            try: await tv.wait_for_function(f"window.__state().phase === 'mg_cut' && window.__state().mg.id === '{g}'", timeout=30000)
            except Exception:
                problems.append(f'minigame {g} did not start: ' + await tv.evaluate("JSON.stringify([window.__state().phase, window.__state().mg && window.__state().mg.id, window.__state().paused, window.__state().players.filter(p => p.asking).map(p => p.name)])")); continue
            r = await pump(240, '', until=lambda s: s['phase'] == 'mg_results' and s['sub'].find('paid') >= 0)
            if not r: problems.append(f'minigame {g} did not reach results')
            await pump(1.5, '')
        await tv.evaluate("window.__admin({cmd:'endgame'})")
        r = await pump(120, '', until=lambda s: s['phase'] == 'end')
        if not r: problems.append('did not reach end')
        await asyncio.sleep(1.2); await snap_tv('end_final', True)
        for ph, size, name, i in phones: await snap_ph(ph, size, 'end_' + await ph_label(ph))
        print('SHOTS', shots, 'PROBLEMS', len(problems))
        for x in sorted(set(problems)): print('  ', x)
        print('ERRORS', errs[:8])
        await b.close()
asyncio.run(main())
