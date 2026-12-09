"""Build private v709 from a verified v708 file.

v709: phone polish (Club standing card, KPI Details hint) and the v676 division card border on the theme accent."""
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
    '9397eba0768062af66c44a876b20cb356aa4fad264601d0e879fb7306131bbd2',  # offline
    '0d541da6ff45a001e0cce1902d340881bc066fcde0962dddb353137568c7c56d',  # community
    '9d5419acfc5ef1903becbdb88b14abdb66ef40bf7d740fd47e76627b00608884',  # member
}:
    parser.error('Expected a verified v708 build')
html = data.decode()

css = (patches/'v709/phone-polish.css').read_text()
assert '</style' not in css.lower()
close = html.rfind('</body>')
assert close > 0
html = html[:close] + f'<style id="v709-phone-polish-style">\n{css}</style>\n' + html[close:]

# Only the visible build names; ids such as v698-member-profile are unrelated and stay as they are.
for name in ('Hello Division G! v708','v708-community','v708-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v708','v709'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
