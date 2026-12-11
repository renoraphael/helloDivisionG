"""Build v725 meeting workspace and poster drafts from a verified private v724 file."""
import re, sys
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
source_hash = sha256(data).hexdigest()
offline_hash = '754cc0a5c675945cb7ea2b2147aa23dabf95f7f2cc0562f5fe79ea87dbc0cfc3'
community_hash = '20bad1c08d2ef9a591a0470df40786294e0bd5e3e923044fd7d6b75383487e2d'
if source_hash not in {
    offline_hash,
    community_hash,
    '45a8c9493500a87351500905f569d616ab1694362386d5c663a594914d4947b9',  # member
}:
    parser.error('Expected a verified v724 build')
html = data.decode()

sys.path.insert(0, str(patches / 'v725'))
sys.dont_write_bytecode = True
from patch import apply

assets = patches / 'v725'
html = apply(html, assets, offline=source_hash == offline_hash, community=source_hash == community_hash)
close = html.rfind('</body>')
assert close > 0 and re.fullmatch(r'</body>\s*</html>\s*', html[close:])
html = (html[:close] + '<style id="v725-meeting-workspace-style">\n' + (assets / 'workspace.css').read_text() + '</style>\n'
        + '<script id="v725-meeting-workspace">\n' + (assets / 'workspace.js').read_text() + '</script>\n' + html[close:])

# Only the visible build names. v724 importer IDs remain in place.
for name in ('Hello Division G! v724', 'v724-community', 'v724-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v724', 'v725'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
