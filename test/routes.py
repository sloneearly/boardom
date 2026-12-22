# Connection fallback tests: the phone must get in even when one route is broken.
import asyncio, time
from playwright.async_api import async_playwright
BASE = __import__('os').environ.get('BASE', 'http://localhost:8080')
GOOD_PS, GOOD_MQ = 'ps=127.0.0.1:9000', 'mq=ws://127.0.0.1:8888,ws://127.0.0.1:8889'
CASES = [
    ('both routes fine: uses direct', f'{GOOD_PS}&{GOOD_MQ}', [], 'direct'),
    ('matchmaker unreachable: uses relay', f'ps=127.0.0.1:9999&{GOOD_MQ}', [], 'relay'),
    ('first broker down: uses the second', 'relay=1&mq=ws://127.0.0.1:8887,ws://127.0.0.1:8889', [], 'relay'),
    ('network blocks device-to-device (what happened on the iPhone): uses relay', f'{GOOD_PS}&{GOOD_MQ}', ['--force-webrtc-ip-handling-policy=disable_non_proxied_udp', '--webrtc-ip-handling-policy=disable_non_proxied_udp'], 'relay'),
    ('all brokers down: direct still works', f'{GOOD_PS}&mq=ws://127.0.0.1:8887', [], 'direct'),
]
async def wait_for(fn, timeout=25, step=0.2):
    t0 = time.time()
    while time.time() - t0 < timeout:
        v = await fn()
        if v: return v, time.time() - t0
        await asyncio.sleep(step)
    return None, timeout
async def main():
    passed = 0
    async with async_playwright() as p:
        for name, qs, phone_args, want in CASES:
            b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
            pb = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'] + phone_args)
            tv = await b.new_page(viewport={'width': 1280, 'height': 720})
            await tv.goto(f'{BASE}/tv/?{qs}&fresh=1&speed=0.5')
            s, _ = await wait_for(lambda: tv.evaluate("window.__state && window.__state() && window.__state().net === 'open' && window.__state()"))
            if not s: print('FAIL', name, '(TV never opened)'); await b.close(); await pb.close(); continue
            ph = await pb.new_page(viewport={'width': 390, 'height': 800})
            await ph.goto(f'{BASE}/?{qs}')
            await ph.fill('input.code', s['code']); await ph.fill('input[placeholder="YOUR NAME"]', 'PHONE'); await ph.click('text=JOIN')
            await asyncio.sleep(1.0); mid = await ph.evaluate("document.getElementById('main').innerText.replace(/\\n+/g, ' / ')")
            got, secs = await wait_for(lambda: ph.evaluate("!!document.querySelector('.chars')"))
            via = await ph.evaluate('window.__via()')
            # round trip: pick a character and see it on the TV
            ok2 = None
            if got:
                await ph.click('.char >> nth=0'); await ph.wait_for_selector('.hats'); await ph.click('.hats .btn >> nth=0')
                ok2, _ = await wait_for(lambda: tv.evaluate("window.__state().players.length === 1 && !!window.__state().players[0].char"), 8)
            ok = bool(got and ok2 and via.startswith(want))
            passed += ok
            print(('PASS ' if ok else 'FAIL ') + name + f'  [joined in {secs:.1f}s via {via.split(" / ")[0] or "nothing"}]')
            if not ok: print('    while waiting the phone said:', mid[:200], '| routes:', via)
            await b.close(); await pb.close()
    print('SUMMARY', passed, '/', len(CASES))
asyncio.run(main())
