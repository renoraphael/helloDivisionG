"""Build private v716 from a verified v715 file.

v716: guided TLI session editor with club-grouped officer attendance."""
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
    '7eedbb079a2e62cbe7a7686fd5e2f112982d17a43990f261f4bc3fa01466cf0f',  # offline
    '6430342f86d4bc48bf7673f78dc644e40a063123fce41b3cce570c424fa00d9f',  # community
    '62b32e771420b83593513852cd4c2b8d26dd24dee2447ffcbed4431daa72036c',  # member
}:
    parser.error('Expected a verified v715 build')
html = data.decode()

js = (patches/'v716/tli-editor.js').read_text()
css = (patches/'v716/editor.css').read_text()
assert '</script' not in js.lower() and '</style' not in css.lower()
# inside the v663 editor script: the TLI editor functions are replaced (not wrapped), so they keep using its helpers
start = html.index('\nfunction openTli(id,tab){') + 1
end = html.index('/* ---------- Contests ---------- */', start)
html = html[:start] + js + html[end:]
close = html.rfind('</body>')
assert close > 0
html = html[:close] + f'<style id="v716-tli-editor-style">\n{css}</style>\n' + html[close:]

# Only the visible build names; ids such as v698-member-profile are unrelated and stay as they are.
for name in ('Hello Division G! v715','v715-community','v715-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v715','v716'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
