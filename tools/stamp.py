#!/usr/bin/env python3
"""Bump the ?v= stamp on every script, stylesheet and module import, so browsers
(phones especially) fetch the new files right after a push instead of a cached copy.
Run before each commit that changes js/ or css/:   python3 tools/stamp.py
"""
import re, pathlib, time
root = pathlib.Path(__file__).resolve().parent.parent
v = time.strftime('%m%d%H%M')
files = [*root.glob('*.html'), *root.glob('*/index.html'), *root.glob('dev/*.html'), *root.glob('js/*.js')]
for f in files:
    s = f.read_text()
    n = re.sub(r"((?:js|css)/[\w.-]+\.(?:js|css)|\./[\w.-]+\.js)(\?v=\d+)?(?=['\"])", lambda m: f"{m.group(1)}?v={v}", s)
    if n != s: f.write_text(n)
print('stamped', v)
