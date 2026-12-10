"""Build private v712 from a verified v711 file.

v712: Settings uses wide windows (two columns), shorter theme card copy."""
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
    '3179f8e1a327be7cb18ea185b1ef1f35bca89e73128b9a1c4d70355098e3ad26',  # offline
    'e7ca747a3cfbc32627cb1f1fb7033e5dab9f3139355559d6383f192fcdab0996',  # community
    '78a95c9f9e44dda4283b6e30ca8a5e5f92f11b74db3833b18b3e4365993d518e',  # member
}:
    parser.error('Expected a verified v711 build')
html = data.decode()

js = (patches/'v712/settings-wide.js').read_text()
css = (patches/'v712/settings-wide.css').read_text()
assert '</script' not in js.lower() and '</style' not in css.lower()
close = html.rfind('</body>')
assert close > 0
html = html[:close] + f'<style id="v712-settings-wide-style">\n{css}</style>\n<script id="v712-settings-wide">\n{js}</script>\n' + html[close:]

# Only the visible build names; ids such as v698-member-profile are unrelated and stay as they are.
for name in ('Hello Division G! v711','v711-community','v711-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v711','v712'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
