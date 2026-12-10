"""Build private v723 from a verified v722 file.

v723: the month is the headline of "Renewed until" labels; officer tiles show full names; a gavel replaces the crown."""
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

# a gavel, the symbol of presiding, replaces the crown wherever it was used; Sergeant at Arms moves to a key
GAVEL = """gavel:'<path d="M13 4l7 7M10 7l7 7M11.5 5.5l-4 4 7 7 4-4M8 12L3 17l2 2 5-5"/>'"""
CROWN_PATH = '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>'
assert GAVEL in html and html.count(CROWN_PATH) == 3
html = html.replace(CROWN_PATH, GAVEL[len("gavel:'"):-1])
swap("""[/president|ketua/i,'gold','crown']""", """[/president|ketua/i,'gold','gavel']""", 'president icon')
swap("""[/sergeant|saa/i,'red','gavel']""", """[/sergeant|saa/i,'red','key']""", 'saa icon')
i_roles = html.index("const ROLES=[[/president|ketua/i")
i_set = html.rindex(" crown:'", 0, i_roles)
html = html[:i_set] + """ key:'<circle cx="8" cy="15.5" r="4.5"/><path d="M11.2 12.3L20 3.5M16.5 7l3 3M13.8 9.7l2.4 2.4"/>',\n""" + html[i_set:]

close = html.rfind('</body>')
assert close > 0
html = (html[:close] + '<style id="v723-officer-tiles-style">\n' + (patches/'v723'/'officers.css').read_text() + '</style>\n' + '<script id="v723-renewal-label">\n' + (patches/'v723'/'renewal-label.js').read_text() + '</script>\n' + html[close:])

# Only the visible build names; ids such as v698-member-profile are unrelated and stay as they are.
for name in ('Hello Division G! v722','v722-community','v722-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v722','v723'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
