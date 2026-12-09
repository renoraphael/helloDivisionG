"""Build private v701 from a verified v700 file.

v701 (owner request 9 December 2026): the Area, TLI Update and Contest Update summary bars get an icon chip, a title,
a shorter sentence and live chips; the Contest Schedule becomes a grid of compact cards
(app-patches/v701 adds scripts and styles)."""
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
    '8f5efb8b12f7854274fc213c24afdc9804f7b6cc62d0703724e7dee505c4b28a',  # offline
    '008013074c9d3b1519211eb115bad389ffe58338aaa045d799b291caaa8ccfc1',  # community
    '85f81c71482ebe727cd4c04de2f80745a61bace9ed84d3e6dcd5444a37ce5453',  # member
}:
    parser.error('Expected a verified v700 build')
html = data.decode()

js = (patches/'v701/page-heroes.js').read_text()
css = (patches/'v701/page-heroes.css').read_text() + (patches/'v701/contest-cards.css').read_text() + (patches/'v701/settings-controls.css').read_text()
assert '</script' not in js.lower() and '</style' not in css.lower()
close = html.rfind('</body>')
assert close > 0
html = html[:close] + f'<style id="v701-page-heroes-style">\n{css}</style>\n<script id="v701-page-heroes">\n{js}</script>\n' + html[close:]

# Only the visible build names; ids such as v698-member-profile are unrelated and stay as they are.
for name in ('Hello Division G! v700','v700-community','v700-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v700','v701'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
