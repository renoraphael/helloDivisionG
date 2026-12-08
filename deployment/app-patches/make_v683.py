"""Build private v683 from a verified v682 file.

v683 (owner request 8 December 2026): the Speeches club picker groups clubs by Area, and the Waiting tile
no longer uses the app-wide "warn" class (pale yellow in the Toastmasters themes, so it was unreadable).
Only deployment/speech-records.js changes."""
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
    '8715c5f7ad170ffa3e2fd5c4e6cddf618b4f59de5efaef5b5c86772f19d265f8',  # offline
    '160fde4ebb73075bd6628c44b9b3ac5d170d56f5cd4b5e8631f55aff391c318c',  # community
    '238f71de86085aca175b855bfdf55b19d656c99a289ba1c7fdb28b8feae220d2',  # member
}:
    parser.error('Expected a verified v682 build')
html = data.decode()

# Hosted builds carry the speech records script: replace it with the redesigned one.
sp = (root/'deployment/speech-records.js').read_text()
assert '</script' not in sp.lower()
m = re.search(r'<script id="hdg-speech-records">.*?</script>', html, re.S)
if m:
    html = html[:m.start()] + '<script id="hdg-speech-records">' + sp + '</script>' + html[m.end():]

for name in ('Hello Division G! v682','v682-community','v682-member'):
    html = html.replace(name, name.replace('v682','v683'))
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
