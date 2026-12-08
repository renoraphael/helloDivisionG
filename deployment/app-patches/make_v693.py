"""Build private v693 from a verified v692 file.

v693 (owner request 9 December 2026): on a computer, Search is a field in the top bar and the results drop down
under it instead of a full-screen panel (app-patches/v693 replaces the v681 script and style)."""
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
    '3f0d14826f3be3ecc8d9894050022e45b5164b5aef7034f2c09b96662f24369c',  # offline
    '5383d230b25b388d27355a05cd77b22576eafa79d149dca628991ebcea25d60f',  # community
    '252f54de1d12caae34d510b42e75a8a258fcd6605b62a95cc23851c5f542e50c',  # member
}:
    parser.error('Expected a verified v692 build')
html = data.decode()

js = (patches/'v693/iphone-upgrades.js').read_text()
css = (patches/'v693/iphone-upgrades.css').read_text()
assert '</script' not in js.lower() and '</style' not in css.lower()
for tag, sid, body in (('style','v681-iphone-upgrades-style',css),('script','v681-iphone-upgrades',js)):
    pat = re.compile(rf'<{tag} id="{sid}">.*?</{tag}>', re.S)
    assert len(pat.findall(html)) == 1, sid
    html = pat.sub(lambda m: f'<{tag} id="{sid}">\n{body}</{tag}>', html)

for name in ('Hello Division G! v692','v692-community','v692-member'):
    html = html.replace(name, name.replace('v692','v693'))
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
