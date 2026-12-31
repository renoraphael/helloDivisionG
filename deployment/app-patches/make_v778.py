"""v778: final sweep. Removes unused style rules and functions, restyles two leftovers and replaces
the browser's own pop-ups with in-app ones (v778/popups.py lists them).

Usage: make_v778.py <v776-or-v777.html> <out.html>
The names to remove are in v778/dead-names.txt and v778/dead-functions.txt. Each is checked
again against the input, so anything a later release starts to use is kept and reported.
"""
import re
import sys
from pathlib import Path

sys.dont_write_bytecode = True
here = Path(__file__).parent / 'v778'
sys.path.insert(0, str(here))
import popups  # noqa: E402
import prune  # noqa: E402

source, output = map(Path, sys.argv[1:])
html = source.read_text(encoding='utf-8')


def swap(old, new, count=1):
    global html
    assert html.count(old) == count, f'{html.count(old)}x {old[:90]}'
    html = html.replace(old, new)


title, = re.findall(r'<title>Hello Division G! (v\d+)</title>', html)
assert title in ('v776', 'v777'), title
swap(f'<title>Hello Division G! {title}</title>', '<title>Hello Division G! v778</title>')
if '__HDG_APP_RELEASE__=' in html:
    for suffix in ('.html', ''):
        name, = re.findall(r"""['"]""" + title + '-community' + re.escape(suffix) + """['"]""", html)
        swap(name, name[0] + 'v778-community' + suffix + name[-1])

size = len(html.encode())
html, css_stats = prune.prune_css(html, (here / 'dead-names.txt').read_text().split())
html, fn_stats = prune.prune_functions(html, (here / 'dead-functions.txt').read_text().split())

html = popups.apply(html)
helper = (here / 'popups.js').read_text(encoding='utf-8')
assert '</script' not in helper.lower()
first = next(start for kind, _, start, *_ in prune.blocks(html) if kind == 'script')
html = html[:first] + f'<script id="v778-popups">\n{helper}</script>\n' + html[first:]

css = (here / 'sweep.css').read_text(encoding='utf-8') + (here / 'popups.css').read_text(encoding='utf-8')
assert '</style' not in css.lower()
closing, = re.findall(r'</body>\s*</html>\s*\Z', html)
swap(closing, f'<style id="v778">\n{css}</style>\n{closing}')

output.write_text(html, encoding='utf-8')
print(f"style rules removed: {css_stats['rules']} ({css_stats['bytes']} chars), empty style blocks: {css_stats['blocks']}")
print(f"functions removed: {len(fn_stats['functions'])} ({fn_stats['bytes']} chars)")
for label, kept in (('style names', css_stats['still used']), ('functions', fn_stats['kept'])):
    if kept:
        print(f'kept because this input uses them, {label}: {" ".join(kept)}')
print(f'v778 written {output} ({size} -> {len(html.encode())} bytes)')
