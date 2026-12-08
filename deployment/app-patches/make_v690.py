"""Build private v690 from a verified v689 file.

v690 (owner request 9 December 2026): the iPhone app's Saved meetings strip above the Agenda's Club / Meeting
dropdowns: club chips in calendar colours and one date card per saved meeting (app-patches/v690)."""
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
    '134dd98e328ee099d51076808063e07a710133eeb86c89ed34a95a23fc1408bb',  # offline
    '7a1c70db58287af81f1f775519ae72bb5ff64b8d2a094e8cffc20b9a85471b83',  # community
    '4e780e1f0b8f15a051725c0a2b99e7928772ab9cb3296e03562a34553843a94a',  # member
}:
    parser.error('Expected a verified v689 build')
html = data.decode()

js = (patches/'v690/saved-meetings.js').read_text()
css = (patches/'v690/saved-meetings.css').read_text()
assert '</script' not in js.lower() and '</style' not in css.lower()
block = f'<style id="v690-saved-meetings-style">\n{css}</style>\n<script id="v690-saved-meetings">\n{js}</script>\n'
close = html.rfind('</body>')
assert close > 0
html = html[:close] + block + html[close:]

for name in ('Hello Division G! v689','v689-community','v689-member'):
    html = html.replace(name, name.replace('v689','v690'))
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
