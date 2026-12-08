"""Build private v692 from a verified v691 file.

v692 (owner request 9 December 2026): the Overview figure sheets (Clubs, Active memberships, TI payments,
Mar 27 secured, Good standing, Suspension risk) follow the iPhone app's drill-down: a summary card and grouped
club lists instead of tables (app-patches/v692 replaces the v682 sheet script and style)."""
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
    'bb9a31888f974c31e81e0ecdb3c4c575904ffa8a752dec1dde57dbe2b39040bf',  # offline
    '2b107b5fb28febf8f18be59ccb1ff5468371c9971bc74d74abba00228def3a4e',  # community
    '218e003eae8d687cf6d55d3090b53f74d4910235fa062574e06598f6c65d30cf',  # member
}:
    parser.error('Expected a verified v691 build')
html = data.decode()

js = (patches/'v692/details.js').read_text()
css = (patches/'v692/details.css').read_text()
assert '</script' not in js.lower() and '</style' not in css.lower()
for tag, sid, body in (('style','v682-details-style',css),('script','v682-details',js)):
    pat = re.compile(rf'<{tag} id="{sid}">.*?</{tag}>', re.S)
    assert len(pat.findall(html)) == 1, sid
    html = pat.sub(lambda m: f'<{tag} id="{sid}">\n{body}</{tag}>', html)

for name in ('Hello Division G! v691','v691-community','v691-member'):
    html = html.replace(name, name.replace('v691','v692'))
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
