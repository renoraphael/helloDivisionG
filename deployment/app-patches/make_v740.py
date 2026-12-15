"""Build v740 from a verified v739 file (it already contains the team photos and the flags): deck cover titles are two deliberate lines, never a wrap."""
import re
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

parser = ArgumentParser(description=__doc__)
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
here = Path(__file__).resolve().parent
data = args.source.read_bytes()
if args.source.resolve() == args.output.resolve() or args.output.resolve().is_relative_to(root / 'docs'):
    parser.error('Use a separate private output path')
KNOWN = ('faecb99f0a7e', '66778cd146cb', 'cb6c305d6a70')  # offline, community, member (v739)
if not sha256(data).hexdigest().startswith(KNOWN):
    parser.error('Expected a verified v739 build')
html = data.decode()

def swap(old, new):
    global html
    assert html.count(old) == 1, (html.count(old), old[:100])
    html = html.replace(old, new)

# 1. cover(): a title may hold a line break; every line is its own nowrap block (the PowerPoint export reads the same lines)
swap('<div class="v728-title">${E(title)}</div>',
     '<div class="v728-title">${String(title).split(\'\\n\').map(l=>`<span class="v740-l">${E(l)}</span>`).join(\'\')}</div>')
# 2. the training cover (the Situation report and Area covers already fit on one line, so they stay as they are)
swap("'Division G · District Officer Training',`${director}", "'Division G\\nDistrict Officer Training',`${director}")

close = html.rfind('</body>')
assert close > 0 and re.fullmatch(r'</body>\s*</html>\s*', html[close:])
html = html[:close] + '<style id="v740-cover-style">\n' + (here / 'v740' / 'cover.css').read_text() + '</style>\n' + html[close:]

for name in ('Hello Division G! v739', 'v739-community', 'v739-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v739', 'v740'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
