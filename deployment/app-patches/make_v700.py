"""Build private v700 from a verified v699 file.

v700 (owner request 9 December 2026): Settings holds preferences only, grouped like iOS Settings; the data cards are
hidden because Database & Imports has them. Also a plain Names & Aliases count, plain history tags, a Browse
records fix and a top bar that fits from 821px to 1280px (app-patches/v700 adds a script and a style)."""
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
    '666885128bb9fd950a346860f3cf7076dc580f312ae1dbc635a43d167f60b804',  # offline
    '292d76db0690ce738326d3a5bd3e05b079e440d656e4a82451f7fe35d3e057a1',  # community
    '24ad5c2fee236d511baf167d10e1d653887bc92147d9ba823cdfca241f0466ef',  # member
}:
    parser.error('Expected a verified v699 build')
html = data.decode()

js = (patches/'v700/settings.js').read_text()
css = (patches/'v700/settings.css').read_text()
assert '</script' not in js.lower() and '</style' not in css.lower()
close = html.rfind('</body>')
assert close > 0
html = html[:close] + f'<style id="v700-settings-style">\n{css}</style>\n<script id="v700-settings">\n{js}</script>\n' + html[close:]

# Only the visible build names; ids such as v698-member-profile are unrelated and stay as they are.
for name in ('Hello Division G! v699','v699-community','v699-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v699','v700'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
