"""Build private v711 from a verified v710 file.

v711: compact Recognition Progress on Overview."""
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
    '4e8a1cc5d8dd52cda12f25da428c69478efc1cc3c8aeacb58a976c3b3409d78d',  # offline
    '451b024de4dc48bd78fc84b4c2d7fba1298af32122a44fb6990d7f5975fd8500',  # community
    '242d01efa58c6530c185e0b2368820f607640eafac4d8874277bcc96406404ce',  # member
}:
    parser.error('Expected a verified v710 build')
html = data.decode()

js = (patches/'v711/recognition-compact.js').read_text()
css = (patches/'v711/recognition-compact.css').read_text()
assert '</script' not in js.lower() and '</style' not in css.lower()
close = html.rfind('</body>')
assert close > 0
html = html[:close] + f'<style id="v711-recognition-compact-style">\n{css}</style>\n<script id="v711-recognition-compact">\n{js}</script>\n' + html[close:]

# Only the visible build names; ids such as v698-member-profile are unrelated and stay as they are.
for name in ('Hello Division G! v710','v710-community','v710-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v710','v711'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
