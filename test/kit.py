# Shared by the footage tests (test/footage*.py): a TV, some phones, checks and the two layout checks from shots.py.
import asyncio, os, time
from playwright.async_api import async_playwright
BASE = os.environ.get('BASE', 'http://localhost:8080')
SRC = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots.py')).read()
OVERLAP_JS = SRC.split('OVERLAP_JS = """')[1].split('"""')[0]
PHONE_JS = SRC.split('PHONE_JS = """')[1].split('"""')[0]
SIZES = [(375, 667), (412, 915), (360, 640), (430, 932)]
NAMES = ['SLONE', 'ANDREA', 'ERIC', 'LUCAS', 'JACKSON', 'MAXIMILLIAN1', 'BARTHOLOMEW2', 'DORIS']
class Kit:
    def __init__(self, name): self.name, self.results, self.errs, self.phones = name, [], [], []; self.out = f'/tmp/{name}'; os.makedirs(self.out, exist_ok=True)
    def check(self, name, ok, info=''):
        self.results.append(bool(ok)); print(('PASS ' if ok else 'FAIL ') + name + (' | ' + str(info) if info != '' else ''), flush=True); return ok
    async def tv_page(self, p, speed='1', size=(1280, 720), extra=''):
        self.b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
        self.ctx = await self.b.new_context(viewport={'width': size[0], 'height': size[1]}); tv = self.tv = await self.ctx.new_page()
        tv.on('pageerror', lambda e: self.errs.append('TV ' + str(e))); tv.on('console', lambda m: self.errs.append('TV ' + m.text) if m.type == 'error' and 'Failed to load' not in m.text else None)
        await tv.add_init_script('window.__collect = true')
        await tv.goto(f'{BASE}/tv/?local=1&speed={speed}&fresh=1&funoff=1{extra}'); await tv.wait_for_function('window.__state && window.__state()'); return tv
    async def join(self, n):
        for i in range(n):
            ph = await self.ctx.new_page(); w, h = SIZES[i % 4]; await ph.set_viewport_size({'width': w, 'height': h}); ph.on('pageerror', lambda e, i=i: self.errs.append(f'PHONE{i} ' + str(e)))
            k = len(self.phones); await ph.goto(f'{BASE}/?local=1&slot=t{k}'); await ph.wait_for_selector('input.code'); await ph.fill('input[placeholder="YOUR NAME"]', NAMES[k]); await ph.click('text=JOIN')
            await ph.wait_for_selector('.chars'); await ph.click(f'.char:not(.taken) >> nth={k}'); await ph.wait_for_selector('.hats'); await ph.click('.hats .btn >> nth=0'); self.phones.append(ph)
        await self.tv.wait_for_timeout(400); return self.phones
    async def st(self, js): return await self.tv.evaluate(f'(() => {{ const s = window.__state(); return {js}; }})()')
    async def admin(self, **m): await self.tv.evaluate('(m) => window.__admin(m)', m)
    async def until(self, js, secs=20, step=0.1, page=None):
        t0 = time.time()
        while time.time() - t0 < secs:
            try: v = await (page.evaluate(js) if page else self.st(js))
            except Exception: v = None # the thing it looks at is not there yet
            if v: return v
            await asyncio.sleep(step)
        return None
    async def screen(self, ph): return await ph.evaluate("document.body.dataset.screen || ''")
    async def text(self, ph): return await ph.evaluate("document.getElementById('main').innerText")
    async def tap(self, ph, text):
        await ph.wait_for_timeout(370) # a fresh question ignores taps for a third of a second (phone.js, GUARDED)
        return await ph.evaluate("(q) => { const b = [...document.querySelectorAll('#main button, #warm button, #deals button')].find((x) => x.offsetParent !== null && !x.disabled && x.textContent.includes(q)); if (!b) return false; b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); b.click(); return true; }", text)
    async def lesson(self, *phones, secs=20): # past the how-to-play lesson, if this game has one for these people
        if not await self.until("s.mg && (s.mg.teach || s.mg.lobby || s.phase === 'mg')", secs): return
        for _ in range(12):
            if not await self.st('!!(s.mg && s.mg.teach)'): return
            for ph in phones or self.phones: await self.tap(ph, 'GOT IT')
            await self.tv.wait_for_timeout(300)
    async def shot(self, page, name): await page.screenshot(path=f'{self.out}/{name}.png')
    async def layout(self, label, phones=()):
        o = await self.tv.evaluate(OVERLAP_JS); self.check(f'TV layout: {label}', not o, '; '.join(o[:3]))
        for ph in phones: q = await ph.evaluate(PHONE_JS); self.check(f'phone layout: {label}', not q, '; '.join(q[:3]))
    async def done(self):
        self.check('no errors on any page', not self.errs, '; '.join(self.errs[:4])[:600]); print(f'{sum(self.results)} of {len(self.results)} passed'); await self.b.close()
        if not all(self.results): raise SystemExit(1)
def run(main, name):
    async def go():
        async with async_playwright() as p: await main(p, Kit(name))
    asyncio.run(go())
