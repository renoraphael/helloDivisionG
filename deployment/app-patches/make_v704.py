"""Build private v704 from a verified v703 file.

v704 (owner request 10 December 2026): signed-in Settings cards in the grouped list style; Database Details tidied
(app-patches/v704 adds two scripts and a style)."""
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
    'e6986b42847af0100c4cce495405cb27f61e57197473af09b39f56f94b0a16c3',  # offline
    '436b2ad0978ed0a18e1e417d49f0276dcd9932a09411ab5986e0d87429e2c1a1',  # community
    'eab3191527262b5e0f00e087d23ed1fc7a74e54960fc1aa70bb8e1960bc7b4ee',  # member
}:
    parser.error('Expected a verified v703 build')
html = data.decode()

js = (patches/'v704/settings-account.js').read_text()
js2 = (patches/'v704/data-details.js').read_text()
css = (patches/'v704/settings-account.css').read_text() + (patches/'v704/data-details.css').read_text()
assert '</script' not in (js+js2).lower() and '</style' not in css.lower()
close = html.rfind('</body>')
assert close > 0
html = html[:close] + f'<style id="v704-details-style">\n{css}</style>\n<script id="v704-settings-account">\n{js}</script>\n<script id="v704-data-details">\n{js2}</script>\n' + html[close:]

# Only the visible build names; ids such as v698-member-profile are unrelated and stay as they are.
for name in ('Hello Division G! v703','v703-community','v703-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v703','v704'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
