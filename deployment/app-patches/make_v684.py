"""Build private v684 from a verified v683 file.

v684 (owner request 8 December 2026): the Search button moves from the sidebar into the top bar, beside the
bell, account and Export. The v681 iPhone-upgrades block (app-patches/v681) is replaced with its updated source."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
import re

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
    '65f9a8829079bfd503740640baf322ef830616751d40f75e37dcd2e2b8029224',  # offline
    'f46e380448fb6b574f5924b4d01429dd79e259a3da1d899002a25d97e909715b',  # community
    '8f14f2e8f73ec24165081758be0a090b11b04145eefab78c4a6945a75cbfa8e4',  # member
}:
    parser.error('Expected a verified v683 build')
html = data.decode()

js = (patches/'v681/iphone-upgrades.js').read_text()
css = (patches/'v681/iphone-upgrades.css').read_text()
assert '</script' not in js.lower() and '</style' not in css.lower()
for tag, ident, body in (('style', 'v681-iphone-upgrades-style', css), ('script', 'v681-iphone-upgrades', js)):
    m = re.search(rf'<{tag} id="{ident}">\n.*?</{tag}>', html, re.S)
    assert m, ident
    html = html[:m.start()] + f'<{tag} id="{ident}">\n{body}</{tag}>' + html[m.end():]

for name in ('Hello Division G! v683','v683-community','v683-member'):
    html = html.replace(name, name.replace('v683','v684'))
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
