"""Build private v687 from the intermediate file of make_v687_step1.py (not the released v686).

v687 (owner request 8 December 2026), Bali Speakers Club slides: two-click Hall of Fame awards (category,
then name) in the order Evaluator, Table Topics, Prepared Speech; a Guest Comments slide before the Group
Photo; the Group Photo title at the top so the middle stays empty (app-patches/v687)."""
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
    'b592e74e6b5e40f838caffcf6bc495743ce6e1615024cf0c22fd42647d862e07',  # offline
    '294b9b76c299c5130c36f85b21d60de633bb1ea198d0c1429ea44f77dc0e08d9',  # community
    'd267c70ae9e598b23bacba6e8f4ceb2c30a0c556e137f887bb0841897c8a7c4e',  # member
}:
    parser.error('Expected a verified v686 build')
html = data.decode()

# The v469 Bali Speakers Club renderer, edited in place.
start = html.index('<script id="v469-bsc-reference-renderer">')
end = html.index('</script>', start)
r = html[start:end]
def swap(old, new):
    global r
    assert r.count(old) == 1, old
    r = r.replace(old, new)
branches = (patches/'v687/bsc-renderer-branches.js').read_text()
assert '</script' not in branches.lower()
swap("}else if(layout==='session-title'){", branches.rstrip('\n'))
html = html[:start] + r + html[end:]

js = (patches/'v687/bsc-hall.js').read_text()
assert '</script' not in js.lower()
close = html.rfind('</body>')
assert close > 0
html = html[:close] + f'<script id="v687-bsc-hall">\n{js}</script>\n' + html[close:]

for name in ('Hello Division G! v686','v686-community','v686-member'):
    html = html.replace(name, name.replace('v686','v687'))
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
