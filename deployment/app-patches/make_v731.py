"""Build v731 from a verified v730 file: Community > Island Map gets a District 87 view (by country and by division) and the Division G map is redrawn on the same frame, as inline SVG."""
import re
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

parser = ArgumentParser(description=__doc__)
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
data = args.source.read_bytes()
if args.source.resolve() == args.output.resolve() or args.output.resolve().is_relative_to(root / 'docs'):
    parser.error('Use a separate private output path')
if sha256(data).hexdigest() not in {
    'a5d420125e7198d4018a77b17fb67788201e5b8dbe12cddf421416ac2f147708',  # offline
    'ab803ad4638d8eaf553f314e31de6ab10b048cac6c92dccbafcd48dfddf66efa',  # community
    '08abee583f776cc88de7d2b3056748c1b165e916b8e5995b2569ca9c507890e0',  # member
}:
    parser.error('Expected a verified v730 build')
html = data.decode()
here = Path(__file__).resolve().parent / 'v731'

def cut(start, end, new):
    global html
    assert html.count(start) == 1 and html.count(end) == 1, (start, end, html.count(start), html.count(end))
    a, b = html.index(start), html.index(end)
    assert a < b, (start, end)
    html = html[:a] + new + html[b:]

# The old Division G map: per-island PNG masks and a second Area Director layout are replaced by one SVG frame.
cut('function renderDivisionMapLegacy(){', '/* v633 — Division map: pins', '')
cut('const DMAP_VIEW=', 'let dmapOpenKey', (here / 'maps.js').read_text() + '\n')
cut('function renderDivisionMapFull(){', 'const COMMUNITY_MAP_REGIONS', '\n')
cut('const BALI_AREA_MAP_URI=', 'function shiftCommunityCalendar', (here / 'maps2.js').read_text() + (here / 'maps3.js').read_text() + '\n')
cut('.dmap-land,.dmap-hl{position:absolute', '.dmap-cap{position:absolute', '')
cut('<style>\n/* v197 — map context polish', '<style>\n/* v198', '')
for gone in ('communityFocusedMapPoint', 'communityFocusedBaliPlace', 'renderAreaDirectorIslandMap', 'renderDivisionMapLegacy', 'BALI_AREA_MAP_URI', 'dmap-land'):
    assert gone not in html, gone

close = html.rfind('</body>')
assert close > 0 and re.fullmatch(r'</body>\s*</html>\s*', html[close:])
geo = (here / 'geo.json').read_text()
assert '</' not in geo
html = (html[:close] + '<style id="v731-maps">\n' + (here / 'maps.css').read_text() + '</style>\n'
        '<script id="hdg-d87-geo" type="application/json">' + geo + '</script>\n'
        '<script>/* the first draw can come before the map data is in the page */try{if(document.getElementById("communityDivisionMap")&&!document.getElementById("communityDivisionMap").hidden)renderDivisionMap();}catch(e){}</script>\n' + html[close:])

for name in ('Hello Division G! v730', 'v730-community', 'v730-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v730', 'v731'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
