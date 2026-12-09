"""Build private v706 from a verified v705 file.

v706: drop a file anywhere to route it to the matching import card; onboarding importers produce the v705 change report."""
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
    'fe0170b5f02d5f80a02f7e1002def1dfd493586391781153e5aef67fac10d4a1',  # offline
    'de2a46fce0728b037beff59406dce2e7d0e40238c7c02121debaafcdf4b5a8c2',  # community
    'fb53871ac353c84f480452138e981c45fe9da08871471f4f20780871f8a7efea',  # member
}:
    parser.error('Expected a verified v705 build')
html = data.decode()

js = (patches/'v706/drop-import.js').read_text()
js2 = (patches/'v706/edge-clip.js').read_text()
css = (patches/'v706/drop-import.css').read_text() + (patches/'v706/edge-clip.css').read_text()
assert '</script' not in (js+js2).lower() and '</style' not in css.lower()
marker = 'function boot0(){'
assert html.count(marker) == 1
html = html.replace(marker, 'window.__hdgV705api={memberDiff,officerDiff,build,save,show,links};' + marker)
close = html.rfind('</body>')
assert close > 0
html = html[:close] + f'<style id="v706-drop-import-style">\n{css}</style>\n<script id="v706-drop-import">\n{js}</script>\n<script id="v706-edge-clip">\n{js2}</script>\n' + html[close:]

# Only the visible build names; ids such as v698-member-profile are unrelated and stay as they are.
for name in ('Hello Division G! v705','v705-community','v705-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v705','v706'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
