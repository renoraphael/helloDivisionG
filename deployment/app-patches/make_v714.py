"""Build private v714 from a verified v713 file.

v714: the contest and TLI editor drawer slides open and closed."""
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
    '94cc142a37239f40b85b997e2926fc1e443de22d6cbdf1d36ab403d5b8075ab3',  # offline
    '15a813daf26700a8377a1f9c6640a64b23d27707205fff78a57f830dc285bba5',  # community
    'f3a9cafbfc05aa1efdb1aec98e681366865c78bfb758b4b9a5bb82e0bf6c8864',  # member
}:
    parser.error('Expected a verified v713 build')
html = data.decode()

js = (patches/'v714/editor-drawer.js').read_text()
css = (patches/'v714/editor-drawer.css').read_text()
assert '</script' not in js.lower() and '</style' not in css.lower()
# the v713 drawer script is replaced (not stacked); its styles stay and the motion styles are added
start = html.index('<script id="v713-editor-drawer">')
end = html.index('</script>', start)
html = html[:start] + '<script id="v713-editor-drawer">\n' + js + html[end:]
close = html.rfind('</body>')
assert close > 0
html = html[:close] + f'<style id="v714-drawer-motion-style">\n{css}</style>\n' + html[close:]

# Only the visible build names; ids such as v698-member-profile are unrelated and stay as they are.
for name in ('Hello Division G! v713','v713-community','v713-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v713','v714'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
