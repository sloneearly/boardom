#!/usr/bin/env python3
"""Bump the ?v= stamp on every script, stylesheet and module import, so browsers
(phones especially) fetch the new files right after a push instead of a cached copy.
Run before each commit that changes js/ or css/:   python3 tools/stamp.py
"""
import re, pathlib, time
root = pathlib.Path(__file__).resolve().parent.parent
v = time.strftime('%m%d%H%M')
# The TV page lists every module it needs, so the browser asks for all of them at once and not one import at a time.
need, todo = [], ['tv.js']
while todo:
    n = todo.pop(0)
    if n in need: continue
    need.append(n); todo += re.findall(r"(?:from|import)\s*\(?\s*['\"]\./([\w.-]+\.js)", (root / 'js' / n).read_text())
page = root / 'tv' / 'index.html'
links = ''.join(f'<link rel="modulepreload" href="../js/{n}">\n' for n in need)
page.write_text(re.sub(r'(<!-- modules: written by tools/stamp.py -->\n).*?(<!-- /modules -->)', lambda m: m.group(1) + links + m.group(2), page.read_text(), flags=re.S))
files = [*root.glob('*.html'), *root.glob('*/index.html'), *root.glob('dev/*.html'), *root.glob('js/*.js')]
for f in files:
    s = f.read_text()
    n = re.sub(r"((?:js|css)/[\w.-]+\.(?:js|css)|\./[\w.-]+\.js)(\?v=\d+)?(?=['\"])", lambda m: f"{m.group(1)}?v={v}", s)
    if n != s: f.write_text(n)
print('stamped', v)
