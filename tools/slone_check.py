#!/usr/bin/env python3
"""Shows which of Slone's slots are filled in and which are still empty, and checks that every
file named in js/slone.js really exists. Run it any time:   python3 tools/slone_check.py
It only reads. It changes nothing."""
import re, pathlib, sys
root = pathlib.Path(__file__).resolve().parent.parent
src = (root / 'js' / 'slone.js').read_text()
code = re.sub(r'(^|\s)//[^\n]*', r'\1', src)          # drop comments
STR = r"'((?:[^'\\]|\\.)*)'|\"((?:[^\"\\]|\\.)*)\""
strings = lambda body: [a or b for a, b in re.findall(STR, body)]

def block(name, open_ch, close_ch):
    m = re.search(r'export const %s = \%s(.*?)\n\%s;' % (name, open_ch, close_ch), code, re.S)
    return m.group(1) if m else ''
def keys(body):
    out = {}
    for m in re.finditer(r'(\w+):\s*(\[[^\]]*\]|' + STR + ')', body):
        out[m.group(1)] = strings(m.group(2))
    return out

filled, empty, problems = [], [], []
def report(label, items, where):
    (filled if items else empty).append((label, len(items), where))

report('House prompts for Open Mic', strings(block('HOUSE_PROMPTS', '[', ']')), 'HOUSE_PROMPTS')
report('Names for the bots', strings(block('FRIEND_BOT_NAMES', '[', ']')), 'FRIEND_BOT_NAMES')
for k, v in keys(block('HOSTO', '{', '}')).items(): report(f'Hosto lines: {k}', [x for x in v if x.strip()], f'HOSTO.{k}')
report('Things to crash into', strings(block('HOUSE_CRASHES', '[', ']')), 'HOUSE_CRASHES')
fd = strings(block('HOUSE_FAKE_DRAWS', '[', ']')); report('Standoff: words that are not DRAW', fd, 'HOUSE_FAKE_DRAWS')
for w in fd:
    if len(w) > 12: problems.append(f'Fake draw word "{w}" is longer than 12 letters and will be cut off')
    if w.strip().upper() == 'DRAW': problems.append('HOUSE_FAKE_DRAWS has the word DRAW in it. It is left out of the game: it would not be a fake')
for k, v in keys(block('RECORDINGS', '{', '}')).items():
    report(f'Recording: {k}', v, f'RECORDINGS.{k}')
    for f in v:
        if not (root / 'assets' / 'audio' / 'slone' / f).is_file(): problems.append(f'RECORDINGS.{k} names "{f}", but assets/audio/slone/{f} does not exist')
for k, v in keys(block('CREDITS', '{', '}')).items(): report(f'Credits row: {k}', [x for x in v if x.strip()], f'CREDITS.{k}')
sk = strings(block('SKETCHES', '[', ']')); report('Your sketches', sk, 'SKETCHES')
for f in sk:
    if not (root / 'assets' / 'slone' / f).is_file(): problems.append(f'SKETCHES names "{f}", but assets/slone/{f} does not exist')
for n in strings(block('FRIEND_BOT_NAMES', '[', ']')):
    if len(n) > 12: problems.append(f'Bot name "{n}" is longer than 12 letters and will be cut off')

# a credit row should only be filled in once the thing it credits exists
rec = keys(block('RECORDINGS', '{', '}')); cred = keys(block('CREDITS', '{', '}'))
has = lambda prefix: any(v for k, v in rec.items() if k.startswith(prefix))
if cred.get('voices') and cred['voices'][0].strip() and not has('hosto_'): problems.append('CREDITS.voices is filled in, but no hosto_ recording is listed yet')
if cred.get('crowd') and cred['crowd'][0].strip() and not has('crowd_'): problems.append('CREDITS.crowd is filled in, but no crowd_ recording is listed yet')
if cred.get('theme') and cred['theme'][0].strip() and not has('theme_'): problems.append('CREDITS.theme is filled in, but no theme_ recording is listed yet')
if has('hosto_') and not (cred.get('voices') and cred['voices'][0].strip()): problems.append('You have Hosto recordings. Fill in CREDITS.voices so the game says whose voice it is')
if has('crowd_') and not (cred.get('crowd') and cred['crowd'][0].strip()): problems.append('You have crowd recordings. Fill in CREDITS.crowd so the game says who the crowd is')

# fill-in marks left in the docs
marks = []
for f in ['README.md', 'SLONE_TODO.md', 'PLAYTESTS.md', 'CUTS.md', 'DESIGN.md']:
    path = root / f
    if path.is_file():
        for i, line in enumerate(path.read_text().splitlines(), 1):
            if '[[SLONE' in line: marks.append(f'{f}:{i}  {line.strip()[:90]}')

print('BOARDOM: Slone\'s slots (js/slone.js)\n')
print(f'FILLED IN ({len(filled)})')
for label, n, where in filled: print(f'  [x] {label}: {n}   ({where})')
print(f'\nSTILL EMPTY ({len(empty)})  The game uses built-in lines and stock sounds for these.')
for label, n, where in empty: print(f'  [ ] {label}   ({where})')
print(f'\nFILL-IN MARKS LEFT IN THE DOCS ({len(marks)})')
for m in marks: print('  ' + m)
print(f'\nPROBLEMS ({len(problems)})')
for pr in problems: print('  ! ' + pr)
sys.exit(1 if problems else 0)
