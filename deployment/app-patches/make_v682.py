"""Build private v682 from a verified v681 file.

v682 (owner request 8 December 2026): event details from the calendar and Overview figures that explain
themselves, both from the iPhone app (app-patches/v682)."""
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
    '783833c0afd4cda2d5424e8dfcb2887edab15b234bfe682940d9c951cbda20c7',  # offline
    'd492184e820ec132f20282b9af9039478aa672a5950ad30df60d1333066ae7a0',  # community
    'e0a2481997dbab00d12bf3deb648c5c7d37db3c6cb1b68a37433cbe3b90612d0',  # member
}:
    parser.error('Expected a verified v681 build')
html = data.decode()

# Hosted builds carry the speech records script: replace it with the redesigned one.
sp = (root/'deployment/speech-records.js').read_text()
assert '</script' not in sp.lower()
m = re.search(r'<script id="hdg-speech-records">.*?</script>', html, re.S)
if m:
    html = html[:m.start()] + '<script id="hdg-speech-records">' + sp + '</script>' + html[m.end():]

js = (patches/'v682/details.js').read_text()
css = (patches/'v682/details.css').read_text()
assert '</script' not in js.lower() and '</style' not in css.lower()
block = f'<style id="v682-details-style">\n{css}</style>\n<script id="v682-details">\n{js}</script>\n'
close = html.rfind('</body>')
assert close > 0
html = html[:close] + block + html[close:]

for name in ('Hello Division G! v681','v681-community','v681-member'):
    html = html.replace(name, name.replace('v681','v682'))
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
