"""Build v734 from a verified v733 file: the toolbar presentation button asks which deck to open (Situation report or District Officer Training) for leaders; Area Directors still open their single deck directly."""
import re
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

parser = ArgumentParser(description=__doc__)
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
data = args.source.read_bytes()
if args.source.resolve() == args.output.resolve() or args.output.resolve().is_relative_to(root / 'docs'):
    parser.error('Use a separate private output path')
if sha256(data).hexdigest() not in {
    '88d82bf66bf200c17fa291f8eee7cd75fed33a52244a4db70eab522bcc07567a',  # offline
    '64ed03dbf9bd43176c48c8a72fa291976c7101152fae48a6f82e4ee6ef1e00aa',  # community
    'b6bfa14d6fffb629b0eae693633b0b9d82847a4b62efaf3f98979eb15c2d6cfd',  # member
}:
    parser.error('Expected a verified v733 build')
html = data.decode()
here = Path(__file__).resolve().parent / 'v734'

def swap(old, new):
    global html
    assert html.count(old) == 1, (html.count(old), old[:80])
    html = html.replace(old, new)

# 1. the toolbar button (leaders get a menu, Area Directors open directly)
swap('<button class="toolbar-icon-btn toolbar-present" onclick="openPresentation()" title="Presentation mode" aria-label="Open presentation mode" type="button">',
     '<button class="toolbar-icon-btn toolbar-present" id="presBtn" onclick="hdgPresentButton()" title="Presentation mode" aria-label="Open presentation mode" aria-haspopup="menu" aria-expanded="false" type="button">')
# 2. the Export menu entry (the only way in on a phone, where the toolbar button is hidden): leaders see both decks, Area Directors the one
swap('''            <button onclick="openPresentation();this.closest('details').removeAttribute('open')" type="button">
              <strong>Presentation preview</strong>
              <span>Open the council presentation</span>
            </button>''',
'''            <button class="pres-ad" onclick="openPresentation();this.closest('details').removeAttribute('open')" type="button">
              <strong>Presentation preview</strong>
              <span>Open the council presentation</span>
            </button>
            <button class="pres-lead" hidden onclick="hdgStartDeck('situation');this.closest('details').removeAttribute('open')" type="button">
              <strong>Presentation: Situation report</strong>
              <span>Renewals, clubs and what needs attention</span>
            </button>
            <button class="pres-lead" hidden onclick="hdgStartDeck('training');this.closest('details').removeAttribute('open')" type="button">
              <strong>Presentation: District Officer Training</strong>
              <span>Map, clubs, team and key dates</span>
            </button>''')
# 3. follow the signed-in role, next to the v732 Presentation-tab toggle
swap("if($('presSingle'))$('presSingle').hidden=u.role!=='area-director';",
     "if($('presSingle'))$('presSingle').hidden=u.role!=='area-director';\n  {const ad=u.role==='area-director';document.querySelectorAll('.pres-ad').forEach(b=>{b.hidden=!ad;});document.querySelectorAll('.pres-lead').forEach(b=>{b.hidden=ad;});}")

close = html.rfind('</body>')
assert close > 0 and re.fullmatch(r'</body>\s*</html>\s*', html[close:])
html = (html[:close] + '<style id="v734-present">\n' + (here / 'menu.css').read_text() + '</style>\n<script id="v734-present-menu">\n' + (here / 'menu.js').read_text() + '</script>\n' + html[close:])

for name in ('Hello Division G! v733', 'v733-community', 'v733-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v733', 'v734'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
