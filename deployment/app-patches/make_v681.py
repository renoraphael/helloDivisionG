"""Build private v681 from a verified v680 file.

v681 (owner request 8 December 2026):
- the Speeches tab redesigned (club picker with series buttons, summary, speaker queue, speeches grouped by meeting,
  stepped roster import) from deployment/speech-records.js;
- iPhone app features: one search for everything (Cmd/Ctrl+K), the screen kept awake while the timer runs,
  sharing images straight to the share sheet, and Add to Home Screen (app-patches/v681)."""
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
    'da89d4d1bc2857fb38b7270ec06d0f838c14c22ef2aefdf8fecc15b53c17a97b',  # offline
    '87cb38b37ba3d031cd7d5442e374c99374d16583e16938ba9da99904e3950965',  # community
    '3ce7c9c957c480bf7dae03917174c56d3c4c285e537b704424f98d6eb31c5a7a',  # member
}:
    parser.error('Expected a verified v680 build')
html = data.decode()

# Hosted builds carry the speech records script: replace it with the redesigned one.
sp = (root/'deployment/speech-records.js').read_text()
assert '</script' not in sp.lower()
m = re.search(r'<script id="hdg-speech-records">.*?</script>', html, re.S)
if m:
    html = html[:m.start()] + '<script id="hdg-speech-records">' + sp + '</script>' + html[m.end():]

js = (patches/'v681/iphone-upgrades.js').read_text()
css = (patches/'v681/iphone-upgrades.css').read_text()
assert '</script' not in js.lower() and '</style' not in css.lower()
block = f'<style id="v681-iphone-upgrades-style">\n{css}</style>\n<script id="v681-iphone-upgrades">\n{js}</script>\n'
close = html.rfind('</body>')
assert close > 0
html = html[:close] + block + html[close:]

for name in ('Hello Division G! v680','v680-community','v680-member'):
    html = html.replace(name, name.replace('v680','v681'))
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
