# The music files: every track named in js/sounds.js loads and decodes, its decoded length matches MUSIC_LEN
# (so the loop seam lands on the beat), every sound effect file the TV and the phone name is there and decodes,
# and switching tracks and playing the jingles throws nothing.
# usage: python3 test/music.py   (with the site served on localhost:8080)
import asyncio, sys, re, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
from playwright.async_api import async_playwright
BASE = __import__('os').environ.get('BASE', 'http://localhost:8080')
results = []
def check(name, ok, info=''):
    results.append(ok); print(('PASS ' if ok else 'FAIL ') + name + (f' | {info}' if info else ''))

LENGTHS_JS = """async () => {
  const S = await import('/js/sounds.js');
  const ac = new AudioContext(), out = [];
  for (const f of new Set(Object.values(S.MUSIC))) {
    const r = await fetch(S.AUDIO_BASE + 'music/' + f + '.mp3');
    if (!r.ok) { out.push([f, 'missing', 0, 0]); continue; }
    const b = await ac.decodeAudioData(await r.arrayBuffer());
    out.push([f, 'ok', b.duration, S.MUSIC_LEN[f] || 0]);
  }
  const st = await fetch(S.AUDIO_BASE + 'sfx/' + S.SFX.sting.f[0] + '.mp3');
  const names = new Set(Object.values(S.PHONE)); for (const d of Object.values(S.SFX)) d.f.forEach((f) => names.add(f));
  const bad = [], own = [];
  for (const f of names) {
    const r = await fetch(S.AUDIO_BASE + 'sfx/' + f + '.mp3');
    if (!r.ok) { bad.push(f); continue; }
    try { const b = await ac.decodeAudioData(await r.arrayBuffer()); if (f.startsWith('boardom_')) own.push([f, b.duration]); } catch (e) { bad.push(f); }
  }
  const ducks = Object.entries(S.SFX).filter(([, d]) => d.duck).map(([k, d]) => [k, d.duck, d.duckTo || 0]);
  return { tracks: out, sting: st.ok, resume: S.MUSIC_RESUME, keys: Object.keys(S.MUSIC), files: Object.values(S.MUSIC), bad, own, ducks, n: names.size };
}"""
SWITCH_JS = """async () => {
  const A = await import('/js/audio.js');
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  A.unlock(); await wait(1500);
  for (const t of ['title', 'lobby', 'board', 'backroom', 'board', 'frenzy', 'results', null, 'board']) { A.music(t); await wait(700); }
  for (const t of ['results', 'end', 'show', 'sly', 'action', 'drive', 'spooky', 'board']) { A.music(t); await wait(500); }
  for (const j of ['turn', 'round', 'mgstart', 'soup', 'win', 'fanfare', 'event', 'frenzy', 'bad', 'sad']) { A.play(j); await wait(250); }
  A.play('sting'); await wait(600); A.cycleSound(); A.cycleSound(); A.cycleSound();
  return A.ready();
}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        page = await b.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e))); page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await page.goto(BASE + '/tv/?local=1'); await page.wait_for_timeout(800)
        got = await page.evaluate(LENGTHS_JS)
        for f, state, dur, want in got['tracks']:
            check(f'{f} loads', state == 'ok')
            if state == 'ok': check(f'{f} length matches MUSIC_LEN', bool(want) and abs(dur - want) < 0.05, f'decoded {dur:.5f} s, listed {want}')
            if f.startswith('boardom_'): check(f'{f} loops over the whole file', abs(dur - want) < 0.003, f'{(dur - want) * 1000:.2f} ms apart')
        check('the winner sting file is there', got['sting'])
        check('every sound effect file loads and decodes', not got['bad'], f"{got['n']} files" + (', missing: ' + ', '.join(got['bad']) if got['bad'] else ''))
        check('BOARDOM has its own jingles', len(got['own']) >= 12, ', '.join(f'{f} {d:.2f}s' for f, d in got['own']))
        check('no jingle is longer than three seconds, bar the sting', all(d <= 3.0 or f == 'boardom_sting' for f, d in got['own']))
        check('a sound never ducks the music for longer than it lasts', all(sec <= 4 and 0 <= to < 1 for _, sec, to in got['ducks']), str(got['ducks']))
        check('every track that resumes is a real track', all(k in got['keys'] for k in got['resume']))
        check('all the music is BOARDOM\'s own', all(f.startswith('boardom_') for f in got['files']), ', '.join(f for f in got['files'] if not f.startswith('boardom_')))
        tunes = set(re.findall(r"tune: '(\w+)'", open(os.path.join(ROOT, 'js', 'scenes.js')).read()))
        check('every minigame tune is a track in MUSIC', tunes <= set(got['keys']), ', '.join(sorted(tunes - set(got['keys']))))
        check('switching tracks and playing the sting works', await page.evaluate(SWITCH_JS) is True)
        check('no errors in the page', not errs, '; '.join(errs[:3]))
        await b.close()
    print(f'{sum(results)} of {len(results)} passed'); sys.exit(0 if all(results) else 1)
asyncio.run(main())
