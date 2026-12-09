"""Build private v708 from a verified v707 file.

v708: Overview lower section rebuilt (club standing, needs attention, area tiles, membership movement)."""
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
    'bc386f12f04f46a5a56bc5f796732f17e72cc88f1b2eff58e923428ea5a24993',  # offline
    'c24f228b7d1e527e1008623883d1907e40d371859da27ac33c8c499fd8252414',  # community
    'c99f3542aebe475eff4f6dbf9baf508b82f724425ffb8e6eb9d5713b02125118',  # member
}:
    parser.error('Expected a verified v707 build')
html = data.decode()

js = (patches/'v708/overview-lower.js').read_text()
css = (patches/'v708/overview-lower.css').read_text()
assert '</script' not in js.lower() and '</style' not in css.lower()
close = html.rfind('</body>')
assert close > 0
html = html[:close] + f'<style id="v708-overview-lower-style">\n{css}</style>\n<script id="v708-overview-lower">\n{js}</script>\n' + html[close:]

# Only the visible build names; ids such as v698-member-profile are unrelated and stay as they are.
for name in ('Hello Division G! v707','v707-community','v707-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v707','v708'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
