"""Build private v723 from a verified v722 file.

v723: the month is the headline of "Renewed until" labels; the standing row is scoped to the profile sheet."""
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
    '509f5c0b3860f9e1628046be94db84d7b14df50e9ed4bbaf11e6c86b698ff0ac',  # offline
    '95efe6fc9a346a1647bad0f54a3407178325215c372520def262e75d2d6ac45c',  # community
    'a5880ae0445278e22195e64bd5819682683d1e054edf498743ac96a7b94c873c',  # member
}:
    parser.error('Expected a verified v722 build')
html = data.decode()

def swap(old, new, label, count=1):
    global html
    assert html.count(old) == count, (label, html.count(old))
    html = html.replace(old, new)

# review fix: no element has the id v722; scope the plain info row to the profile sheet's real id instead
assert html.count(':is(#v722,.clubx-statuses)') > 0
html = html.replace(':is(#v722,.clubx-statuses)', '#clubProfileSheetBody .clubx-statuses')

# the month is joined by a non-breaking space after the split, so the Overview figure match accepts any space
swap('|renewed until mar 2027|', r'|renewed until mar\s2027|', 'kpi match any space')

close = html.rfind('</body>')
assert close > 0
html = (html[:close] + '<script id="v723-renewal-label">\n' + (patches/'v723'/'renewal-label.js').read_text() + '</script>\n' + html[close:])

# Only the visible build names; ids such as v698-member-profile are unrelated and stay as they are.
for name in ('Hello Division G! v722','v722-community','v722-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v722','v723'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
