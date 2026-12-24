"""Build v746 from a verified v745 file: the six meeting stage tool buttons (Agenda, Prepare Table Topics, Review deck, Present / Resume, Timer, Open voting) get an outline icon before their label. Labels, actions and behaviour are unchanged; the icon takes the button colour, so the selected state colours it too.
Same data model and markup as v745; works on the offline, community and member files.
Usage: python3 make_v746.py <verified v745 file> <private output path>"""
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
KNOWN = ('1f721f49a5b5', 'd7c5aa8aebb7', '08bbe635ce8f')  # offline, community, member (v745)
if not sha256(data).hexdigest().startswith(KNOWN):
    parser.error('Expected a verified v745 build')
html = data.decode()

def swap(old, new):
    global html
    assert html.count(old) == 1, (html.count(old), old[:100])
    html = html.replace(old, new)

SVG = ('<svg class="v746-ic" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" '
       'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{}</svg>')
ICONS = {
    # clipboard with lines
    'agenda': '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
    # speech bubble with a question mark
    'ttm': '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    # presentation screen
    'deck': '<path d="M2 3h20"/><path d="M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3"/><path d="m7 21 5-5 5 5"/>',
    # play triangle
    'present': '<polygon points="6 3 20 12 6 21 6 3"/>',
    # stopwatch
    'timer': '<line x1="10" x2="14" y1="2" y2="2"/><line x1="12" x2="15" y1="14" y2="11"/><circle cx="12" cy="14" r="8"/>',
    # square with a tick (check-in box)
    'vote': '<path d="M21 10.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12.5"/><path d="m9 11 3 3L22 4"/>',
}
# (long label, short label for phones under 520px). aria-label keeps the long text for screen readers.
LABELS = {
    'agenda': ('Agenda', 'Agenda'), 'ttm': ('Prepare Table Topics', 'Table Topics'), 'deck': ('Review deck', 'Deck'),
    'present': ('Present / Resume', 'Present'), 'timer': ('Timer', 'Timer'), 'vote': ('Open voting', 'Voting'),
}
for action, (long_label, short_label) in LABELS.items():
    # 1. The icon goes before the label; the action does not change. Long and short labels are shown by CSS.
    swap(f'<button type="button" data-v725-action="{action}">{long_label}</button>',
         f'<button type="button" data-v725-action="{action}" aria-label="{long_label}">' + SVG.format(ICONS[action])
         + f'<span class="v746-long">{long_label}</span><span class="v746-short">{short_label}</span></button>')

# 2. Styles, then the version label
close = html.rfind('</body>')
assert close > 0
html = html[:close] + '<style id="v746-icons-style">\n' + (here / 'v746' / 'icons.css').read_text() + '</style>\n' + html[close:]
for name in ('Hello Division G! v745', 'v745-community', 'v745-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v745', 'v746'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
