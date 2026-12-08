"""Build private v685 from a verified v684 file.

v685 (owner request 8 December 2026): the top bar follows the usual web order: Search, then Export and
Present, then theme and notifications, then the account and Sign out. The v681 iPhone-upgrades block
(app-patches/v681) is replaced with its updated source."""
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
    '8798ff392c3e26697ae6741877db286496b562684bbd72da7958d57d3977ed96',  # offline
    '54bc465fc1aa90453e1b0cb11603335c105e08252fe3ff7dd23a7e223575f325',  # community
    '6c95bca045d47d64b4f5c56aa4e663dc172c7a5fb530e262d339908d5c508f10',  # member
}:
    parser.error('Expected a verified v684 build')
html = data.decode()

js = (patches/'v681/iphone-upgrades.js').read_text()
css = (patches/'v681/iphone-upgrades.css').read_text()
assert '</script' not in js.lower() and '</style' not in css.lower()
for tag, ident, body in (('style', 'v681-iphone-upgrades-style', css), ('script', 'v681-iphone-upgrades', js)):
    m = re.search(rf'<{tag} id="{ident}">\n.*?</{tag}>', html, re.S)
    assert m, ident
    html = html[:m.start()] + f'<{tag} id="{ident}">\n{body}</{tag}>' + html[m.end():]

for name in ('Hello Division G! v684','v684-community','v684-member'):
    html = html.replace(name, name.replace('v684','v685'))
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
