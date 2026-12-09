"""Build private v699 from a verified v698 file.

v699 (owner request 9 December 2026): Database & Imports (#data-hub, leader-only) is redesigned in the iPhone-app
style: freshness tiles, import tiles that open the existing cards in place, one Maintenance card, collapsed
Names & Aliases, Backup with a separate danger area, a history timeline and one About disclosure. Existing DOM
nodes are moved, never cloned (app-patches/v699 adds a script and a style)."""
import re
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

parser = ArgumentParser(description=__doc__)
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
patches = Path(__file__).resolve().parent
root = patches.parents[1]
data = args.source.read_bytes()
if args.source.resolve()==args.output.resolve() or args.output.resolve().is_relative_to(root/'docs'):
    parser.error('Use a separate private output path')
if sha256(data).hexdigest() not in {
    'e8d50e214784eecddb560fdb46c9cbda7f2cb1dd926f2127d86d6e0524a68dbe',  # offline
    'b209c968cf06c73fd8516c564d5296dbc1bbb6785f1b91dbc33431d534f18af4',  # community
    '37b6ed78c1601c43e7fda2e00112f9b03da037e39f2926523d950f7f93a1956b',  # member
}:
    parser.error('Expected a verified v698 build')
html = data.decode()

js = (patches/'v699/data-hub.js').read_text()
css = (patches/'v699/data-hub.css').read_text()
assert '</script' not in js.lower() and '</style' not in css.lower()
close = html.rfind('</body>')
assert close > 0
html = html[:close] + f'<style id="v699-data-hub-style">\n{css}</style>\n<script id="v699-data-hub">\n{js}</script>\n' + html[close:]

# Only the visible build names; ids such as v698-member-profile are unrelated and stay as they are.
for name in ('Hello Division G! v698','v698-community','v698-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v698','v699'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
