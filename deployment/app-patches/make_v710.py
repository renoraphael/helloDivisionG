"""Build private v710 from a verified v709 file.

v710: compact Renewal Outlook on Overview."""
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
    'a5e90659c728bfa5969029345b8a12ee49a58838c6499ab8cbae62c23112af38',  # offline
    '3e3b56c9cc01af2a6552161fcd14598f184f87002a6d9fc936beb055fd77db46',  # community
    'be830a1ff3cd5f0f18d5489d226201e0e81e811ac3ea5fd1979aa178a9c52014',  # member
}:
    parser.error('Expected a verified v709 build')
html = data.decode()

js = (patches/'v710/renewal-outlook.js').read_text()
css = (patches/'v710/renewal-outlook.css').read_text()
assert '</script' not in js.lower() and '</style' not in css.lower()
close = html.rfind('</body>')
assert close > 0
html = html[:close] + f'<style id="v710-renewal-outlook-style">\n{css}</style>\n<script id="v710-renewal-outlook">\n{js}</script>\n' + html[close:]

# Only the visible build names; ids such as v698-member-profile are unrelated and stay as they are.
for name in ('Hello Division G! v709','v709-community','v709-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v709','v710'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
