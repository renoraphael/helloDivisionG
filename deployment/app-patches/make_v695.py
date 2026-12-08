"""Build private v695 from a verified v694 file.

v695 (owner request 9 December 2026): the member profile gets status tiles, section icons and coloured,
tappable facts, like the club profile and the iPhone app (app-patches/v695 adds a script and a style)."""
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
    '55279b0ef5af384333a8c4530262e67e79edcf788a9374f1d3835c3d709bba52',  # offline
    '14a625ec43103f3bc51c4c014e3615e1c4430f80a80e17c08e015ad0b5dc92fc',  # community
    '2a3f9f4a16f69b5a1d88f2570d73c05f9c64c54bd3d1fed3aa558e744ff8868c',  # member
}:
    parser.error('Expected a verified v694 build')
html = data.decode()

tiles_js = (patches/'v695/member-profile.js').read_text()
tiles_css = (patches/'v695/member-profile.css').read_text()
assert '</script' not in tiles_js.lower() and '</style' not in tiles_css.lower()
close = html.rfind('</body>')
assert close > 0
html = html[:close] + f'<style id="v695-member-profile-style">\n{tiles_css}</style>\n<script id="v695-member-profile">\n{tiles_js}</script>\n' + html[close:]

for name in ('Hello Division G! v694','v694-community','v694-member'):
    html = html.replace(name, name.replace('v694','v695'))
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
