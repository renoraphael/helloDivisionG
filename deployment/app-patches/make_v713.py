"""Build private v713 from a verified v712 file.

v713: contest and TLI editors open in a side drawer; cards no longer stretch."""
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
    '7e7b202a839d21397590361dd88061a4b6caeb84917e5022865fea8702f1b768',  # offline
    '26eebe490f7224242b383b123183b5def8106ee94ff2de8a71c1f37db7a764b5',  # community
    '1b47fcb13eafcb619aae3f53bc8c1e7cd8f4840591c11aa84f8dd959c19a8a53',  # member
}:
    parser.error('Expected a verified v712 build')
html = data.decode()

js = (patches/'v713/editor-drawer.js').read_text()
css = (patches/'v713/editor-drawer.css').read_text()
assert '</script' not in js.lower() and '</style' not in css.lower()
close = html.rfind('</body>')
assert close > 0
html = html[:close] + f'<style id="v713-editor-drawer-style">\n{css}</style>\n<script id="v713-editor-drawer">\n{js}</script>\n' + html[close:]

# Only the visible build names; ids such as v698-member-profile are unrelated and stay as they are.
for name in ('Hello Division G! v712','v712-community','v712-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v712','v713'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
