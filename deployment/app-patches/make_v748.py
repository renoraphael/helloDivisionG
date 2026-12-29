"""Build v748 from a verified v747 offline or community file: tidies the Members list and Officers list imports (Data hub).
 - Nothing in the import panels is clipped: the panel cards are transparent with no padding, and an overflow clip on them cut the first
   letter of each heading and let the stepper run to the edge. Headings (Members list, Officers list, Visit reports, Match the columns) now have room.
 - After a file is chosen, a short summary card replaces the long form, as one card: the file row, a hairline, "195 members · 14 clubs ·
   file from 29 Dec 2026", "✓ Columns recognised", one plain line about members missing from the file (with a "Change" action), the Import
   members button, then "More options" as a text action. Sizes follow project/DESIGN_LANGUAGE.md. The column grid, the missing-members
   switch and the import date sit in a closed "More options", which opens itself (with a reason) only when a required column is not recognised
   or the mapping is suspicious. All ids and handlers are unchanged, so applyMembershipImport is untouched.
 - The Officers list follows the same pattern ("98 officer rows · 14 clubs · file from …"), with the column grid and list date in "More options";
   applyOfficerImport is untouched. All drop zones are one column that cannot grow past the card, and their text wraps.
 - When First/Middle/Last Name are combined, the member-name choice reads "First + Middle + Last Name (combined)" (its value stays empty).
Offline and community only; the member build has no import screen and stays on v746.
Usage: python3 make_v748.py <verified v747 offline or community file> <private output path>"""
import argparse, re
from hashlib import sha256
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
here = Path(__file__).resolve().parent
data = args.source.read_bytes()
if args.source.resolve() == args.output.resolve() or args.output.resolve().is_relative_to(root / 'docs'):
    parser.error('Use a separate private output path')
KNOWN = ('cbb55cbde29c', '00f992fd927e')  # offline, community (released v747)
if not sha256(data).hexdigest().startswith(KNOWN):
    parser.error('Expected a verified v747 offline or community build')
html = data.decode()
close = html.rfind('</body>')
assert close > 0
html = (html[:close] + '<style id="v748-import-style">\n' + (here / 'v748' / 'import.css').read_text() + '</style>\n'
        + (here / 'v748' / 'import.js').read_text() + html[close:])
for name in ('Hello Division G! v747', 'v747-community'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v747', 'v748'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
