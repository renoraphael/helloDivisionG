"""v774: the app side of database stages 3-6 (club fields, visit reports, templates, task notes, changes-only download).

Usage: make_v774.py <v773.html> <out.html>
The website build reads and saves through the new tables and keeps writing the shared record (until stage 7).
The offline file changes only its version and the shared task-screen code.
"""
import re
import sys
from pathlib import Path

here = Path(__file__).parent / 'v774'
sys.path.insert(0, str(here))
import swaps  # noqa: E402

source, output = map(Path, sys.argv[1:])
html = source.read_text(encoding='utf-8')


def swap(old, new, count=1):
    global html
    assert html.count(old) == count, f'{html.count(old)}x {old[:90]}'
    html = html.replace(old, new)


swap('<title>Hello Division G! v773</title>', '<title>Hello Division G! v774</title>')
website = '__HDG_APP_RELEASE__=' in html
if website:
    for suffix in ('.html', ''):
        name, = re.findall(r"""['"]v773-community""" + re.escape(suffix) + """['"]""", html)
        swap(name, name[0] + 'v774-community' + suffix + name[-1])

for old, new in swaps.TASKS + swaps.VISITS:
    swap(old, new)

tail = ''
if website:
    for old, new in swaps.ADAPTER + swaps.WORKSPACE + swaps.MODEL + swaps.LIBRARY:
        swap(old, new)
    js = (here / 'db.js').read_text(encoding='utf-8')
    assert '</script' not in js.lower()
    tail = ('<style id="v774">\nbody.hdg-no-visits #visit-reports{display:none!important}\n</style>\n'
            f'<script id="v774-js">\n{js}</script>\n')

closing, = re.findall(r'</body>\s*</html>\s*\Z', html)
swap(closing, tail + closing)
output.write_text(html, encoding='utf-8')
print('v774 written', output)
