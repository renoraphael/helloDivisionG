"""Build private v696 from a verified v695 file.

v696 (owner request 9 December 2026): the member profile drops the Edit identity button, which opened the same
editor as the first club's Edit membership (app-patches/v696 replaces the v695 member profile script and style)."""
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
    '884335988cf646c4eca24f175d53153a230a11c392e14e5c9e5a3300c8d4cc4a',  # offline
    'b201b650c601a172d6d1524111fa0b27ef668c5f472d5e56c4ab1e6e4ac30896',  # community
    '24169b5e8359552f58ead1c95ab5e77cdb39f44b87dd2ffe56157fec72d8edec',  # member
}:
    parser.error('Expected a verified v695 build')
html = data.decode()

js = (patches/'v696/member-profile.js').read_text()
css = (patches/'v696/member-profile.css').read_text()
assert '</script' not in js.lower() and '</style' not in css.lower()
for tag, sid, body in (('style','v695-member-profile-style',css),('script','v695-member-profile',js)):
    pat = re.compile(rf'<{tag} id="{sid}">.*?</{tag}>', re.S)
    assert len(pat.findall(html)) == 1, sid
    html = pat.sub(lambda m: f'<{tag} id="{sid}">\n{body}</{tag}>', html)

for name in ('Hello Division G! v695','v695-community','v695-member'):
    html = html.replace(name, name.replace('v695','v696'))
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
