#!/usr/bin/env python3
"""Film the opening for TV boxes, which cannot draw it fast enough: assets/film/opening.mp4.
Run it again after any change to how the opening looks or how long it lasts, with the site served on localhost:8080:
    python3 tools/film.py          (needs playwright, Chrome and ffmpeg. About four minutes)
Every frame is drawn on a clock of our own, 30 a second, with everything turned on. Four pages film four stretches,
each starting at a cut. No sound: the game plays that itself.
"""
import asyncio, base64, os, pathlib, subprocess, sys, tempfile
from playwright.async_api import async_playwright
BASE = os.environ.get('BASE', 'http://localhost:8080')
OUT = pathlib.Path(__file__).resolve().parent.parent / 'assets' / 'film' / 'opening.mp4'
FPS = 30
CLOCK = """(() => { let now = 1000, cbs = []; performance.now = () => now; window.__film = true;
  window.requestAnimationFrame = (f) => cbs.push(f);
  window.__step = (ms) => { now += ms; const c = cbs; cbs = []; for (const f of c) f(now); };
  window.__shot = () => document.getElementById('c').toDataURL('image/jpeg', 0.95).split(',')[1]; })()"""

async def film(browser, a, b, folder):
    page = await (await browser.new_context(viewport={'width': 1920, 'height': 1080})).new_page()
    await page.add_init_script(CLOCK)
    await page.goto(f'{BASE}/tv/?local=1&fresh=1&intro=1&funoff=1&lite=0'); await page.wait_for_function('window.__step && window.__front')
    async def step(): await page.evaluate(f'window.__step({1000 / FPS})')
    for _ in range(50):
        await step(); await asyncio.sleep(0.05)
        if await page.evaluate('window.__front()') == 'gate': break
    await page.keyboard.press('Enter')
    end = await page.evaluate('window.__frontT().end'); T = await page.evaluate('window.__frontT()')
    first, last = round(T[a] * FPS), round((T[b] if b else end) * FPS)
    if first: await page.evaluate(f'window.__frontAge({first / FPS - 1})')
    for _ in range(FPS - 1 if first else 0): await step()
    for n in range(first, last):
        await step()
        (folder / f'{n:05d}.jpg').write_bytes(base64.b64decode(await page.evaluate('window.__shot()')))
        if (n - first) % 60 == 0: print(a, n - first, 'of', last - first, flush=True)

async def main():
    with tempfile.TemporaryDirectory() as d:
        folder = pathlib.Path(d)
        async with async_playwright() as p:
            bs = [await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']) for _ in range(4)]
            await asyncio.gather(*[film(b, *r, folder) for b, r in zip(bs, [('on', 'cards'), ('cards', 'plan'), ('plan', 'strip'), ('strip', None)])])
            for b in bs: await b.close()
        OUT.parent.mkdir(exist_ok=True)
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-framerate', str(FPS), '-i', str(folder / '%05d.jpg'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-tune', 'animation',
                        '-profile:v', 'high', '-level', '4.0', '-pix_fmt', 'yuv420p', '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-g', '60', '-movflags', '+faststart', str(OUT)], check=True)
    print(OUT, round(OUT.stat().st_size / 1e6, 1), 'MB')
asyncio.run(main())
