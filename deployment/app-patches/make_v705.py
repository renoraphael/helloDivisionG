"""Build private v705 from a verified v704 file.

v705: "What changed" report after Members list / Officers list imports (app-patches/v705)."""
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
    'f4b42c02419718a588cf617a106664050e29de955e77d5cbce0456ad73a24ef1',  # offline
    '8e10235c2c773258ee001b97923be58e2d7acf41293b4c42f5d77308c5f62956',  # community
    '92a56d98484eadfafdc70cb782ec5e81e2bda1bfc6be43740e7cbda2af2c4972',  # member
}:
    parser.error('Expected a verified v704 build')
html = data.decode()

js = (patches/'v705/change-report.js').read_text()
css = (patches/'v705/change-report.css').read_text()
assert '</script' not in js.lower() and '</style' not in css.lower()
close = html.rfind('</body>')
assert close > 0
html = html[:close] + f'<style id="v705-change-report-style">\n{css}</style>\n<script id="v705-change-report">\n{js}</script>\n' + html[close:]

# Only the visible build names; ids such as v698-member-profile are unrelated and stay as they are.
for name in ('Hello Division G! v704','v704-community','v704-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v704','v705'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
