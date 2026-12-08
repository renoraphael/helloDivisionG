"""Build private v694 from a verified v693 file.

v694 (owner request 9 December 2026): club profile tiles get icons and colour coding, and Current members,
Mar 27 secured and Sep 27 secured open the members behind them (app-patches/v694: the v682 sheet script is
replaced with one that adds the member lists; the tile script and style are added)."""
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
    '77d0dca16e03ebbdc15f9e88eaff0e93c92cb34b811e9f56719fe2bfd7c7d590',  # offline
    '568268bad43618074bd55b974a8043e692586221b76be3444035c62cfdadb870',  # community
    'edaa2e47c7f54d4153a5b58bbe274abe037706d6367234e633736a2e01cbe65a',  # member
}:
    parser.error('Expected a verified v693 build')
html = data.decode()

js = (patches/'v694/details.js').read_text()
assert '</script' not in js.lower()
pat = re.compile(r'<script id="v682-details">.*?</script>', re.S)
assert len(pat.findall(html)) == 1
html = pat.sub(lambda m: f'<script id="v682-details">\n{js}</script>', html)

tiles_js = (patches/'v694/club-tiles.js').read_text()
tiles_css = (patches/'v694/club-tiles.css').read_text()
assert '</script' not in tiles_js.lower() and '</style' not in tiles_css.lower()
close = html.rfind('</body>')
assert close > 0
html = html[:close] + f'<style id="v694-club-tiles-style">\n{tiles_css}</style>\n<script id="v694-club-tiles">\n{tiles_js}</script>\n' + html[close:]

for name in ('Hello Division G! v693','v693-community','v693-member'):
    html = html.replace(name, name.replace('v693','v694'))
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
