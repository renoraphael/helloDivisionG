"""Build private v703 from a verified v702 file.

v703 (owner request 9 December 2026): the import cards in Database & Imports get a compact stepper and a drop zone
(app-patches/v703 adds a script and a style)."""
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
    '70bf8777e691ebb18a24582dd5463da066f3a751e8ac7d3cf83f1023aabaa9b7',  # offline
    'ab9cd25a7a2885cd9a71ba7bf40ed456fd6b32c92904e133b2daa5ec2d24921b',  # community
    '3ca506eba8ea8a5f38c928aaf04addfff94f9674283db5e470c56be7a2e0cb5f',  # member
}:
    parser.error('Expected a verified v702 build')
html = data.decode()

js = (patches/'v703/importers.js').read_text()
css = (patches/'v703/importers.css').read_text()
assert '</script' not in js.lower() and '</style' not in css.lower()
close = html.rfind('</body>')
assert close > 0
html = html[:close] + f'<style id="v703-importers-style">\n{css}</style>\n<script id="v703-importers">\n{js}</script>\n' + html[close:]

# Only the visible build names; ids such as v698-member-profile are unrelated and stay as they are.
for name in ('Hello Division G! v702','v702-community','v702-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v702','v703'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
