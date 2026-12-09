"""Build private v707 from a verified v706 file.

v707: theme consistency. v681-v706 components take surfaces, accent, borders and muted text from theme variables."""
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
    'a8258fe024aa0dc2d4dbd2a024d8fc892f8c7bfcafd3a567f669910c0bc0aff2',  # offline
    '72775edc5bea36dd187ae71c4b01c6b4fe9cebf27816c91aa89837df70622e39',  # community
    '206975d5499d196fc837c5c5ef1e8cae693f21326c1177f985e79972a32af870',  # member
}:
    parser.error('Expected a verified v706 build')
html = data.decode()

css = (patches/'v707/theme.css').read_text()
assert '</style' not in css.lower()

# Swap the hard-coded navy surfaces, accent blue, borders and muted text of the v681-v706 components for theme variables.
# Only these style blocks are touched; the original value stays as the fallback (Division G blue).
IDS = r'v681-iphone-upgrades-style|v682-details-style|v694-club-tiles-style|v698-member-profile-style|v697-dcp-sheet-style|v699-data-hub-style|v700-settings-style|v701-page-heroes-style|v702-tli-compact-style|v703-importers-style|v704-details-style|v705-change-report-style|v706-drop-import-style'
RULES = [
 (r'rgba\(8,47,92,\.9\d\)', lambda m: f'var(--hdg-sheet-a,{m.group(0)})'),
 (r'#092d56|#0c2a57|#0a2a4e', lambda m: f'var(--hdg-sheet-s,{m.group(0)})'),
 (r'rgba\(7,58,112,(\.\d+)\)', lambda m: f'rgba(var(--hdg-field-rgb,7,58,112),{m.group(1)})'),
 (r'rgb\(10,70,136\)|#0a4688', lambda m: f'var(--hdg-btn,{m.group(0)})'),
 (r'rgba\(13,92,198,\.8\)', lambda m: f'var(--hdg-btn-hover,{m.group(0)})'),
 (r'#0d3a74', lambda m: f'var(--hdg-th,{m.group(0)})'),
 (r'#8fbcff|#8fc2ff', lambda m: f'var(--hdg-accent,{m.group(0)})'),
 (r'rgba\(143,188,255,(\.\d+)\)', lambda m: f'rgba(var(--hdg-accent-rgb,143,188,255),{m.group(1)})'),
 (r'rgba\(118,175,255,(\.\d+)\)', lambda m: f'rgba(var(--hdg-accent-rgb,118,175,255),{m.group(1)})'),
 (r'rgba\(107,160,218,(\.\d+)\)', lambda m: f'rgba(var(--hdg-line-rgb,107,160,218),{m.group(1)})'),
 (r'#b7c6da', lambda m: f'var(--hdg-mut,{m.group(0)})'),
 (r'#a9b9ce|#93a6bf|#8fa3bd|#9fb0c6', lambda m: f'var(--hdg-mut2,{m.group(0)})'),
 (r'rgba\((3,14,34|6,30,70|2,16,34),(\.\d+)\)', lambda m: f'rgba(var(--hdg-back-rgb,{m.group(1)}),{m.group(2)})'),
]
swapped = {}
def themed(m):
    text = m.group(3)
    for pat, fn in RULES:
        text, n = re.subn(pat, fn, text)
        swapped[pat] = swapped.get(pat, 0) + n
    return m.group(1) + text + m.group(4)
html, nblocks = re.subn(r'(<style id="(' + IDS + r')"[^>]*>)(.*?)(</style>)', themed, html, flags=re.S)
assert nblocks == len(IDS.split('|')), nblocks
print('style blocks themed:', nblocks, 'replacements:', sum(swapped.values()))

close = html.rfind('</body>')
assert close > 0
html = html[:close] + f'<style id="v707-theme-style">\n{css}</style>\n' + html[close:]

# Only the visible build names; ids such as v698-member-profile are unrelated and stay as they are.
for name in ('Hello Division G! v706','v706-community','v706-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v706','v707'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
