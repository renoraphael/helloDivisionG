"""Build private v702 from a verified v701 file.

v702 (owner request 9 December 2026): the TLI Update page is compact and shows which clubs earn TLI credit
(app-patches/v702 adds a script and a style)."""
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
    'c77b3ddbc050e03b89f63a9a88ac013e408a5320f6052f36651e48272260e958',  # offline
    '510c0f5046a2f9f1c28f44a125433c2b5c93de51e8c65b0c681ff93aa2474e11',  # community
    '2fce7f644577436ed30fceef83e03886acdc39b9ba08c6aaf1286aa173fc24ae',  # member
}:
    parser.error('Expected a verified v701 build')
html = data.decode()

js = (patches/'v702/tli-compact.js').read_text()
css = (patches/'v702/tli-compact.css').read_text()
assert '</script' not in js.lower() and '</style' not in css.lower()
close = html.rfind('</body>')
assert close > 0
html = html[:close] + f'<style id="v702-tli-compact-style">\n{css}</style>\n<script id="v702-tli-compact">\n{js}</script>\n' + html[close:]

# Only the visible build names; ids such as v698-member-profile are unrelated and stay as they are.
for name in ('Hello Division G! v701','v701-community','v701-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v701','v702'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
