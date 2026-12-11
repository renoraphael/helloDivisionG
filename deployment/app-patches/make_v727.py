"""Build v727 from the three pinned v726 HTML inputs in a private directory."""
import re
import sys
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

SOURCE_HASHES = {
    'HelloDivisionG_v726.html': '28adcd913410ec48fcb0831ca53d5b9659105ab3ef804428b9dcb7193221f951',
    'v726-community.html': '68d99333e47aece647851e2946d5273f7e52c3b2cb1d33cd30a5207f60969f0d',
    'v726-member.html': 'fbc160f5fa029135978f6862358f9412a94577eb4a8945a4233d9bd7da4bc072',
}

parser = ArgumentParser(description=__doc__)
parser.add_argument('source_directory', type=Path)
parser.add_argument('output_directory', type=Path)
args = parser.parse_args()
patches = Path(__file__).resolve().parent
root = patches.parents[1]
output = args.output_directory.resolve()
if output.is_relative_to(root) and not output.is_relative_to(root/'private-app'):
    parser.error('Use a private output directory outside the repository or under private-app.')

sources = {}
for name, expected in SOURCE_HASHES.items():
    data = (args.source_directory / name).read_bytes()
    if sha256(data).hexdigest() != expected:
        parser.error(f'Expected the verified v726 input for {name}')
    sources[name] = data.decode()

sys.path.insert(0, str(patches/'v727'))
sys.dont_write_bytecode = True
from patch import apply

builds = {}
for name, html in sources.items():
    html = apply(html, sources['HelloDivisionG_v726.html'], patches/'v727',
                 community=name == 'v726-community.html', offline=name == 'HelloDivisionG_v726.html')
    # Preserve older feature IDs, data attributes and CSS selectors.
    for label in ('Hello Division G! v726', 'v726-community', 'v726-member'):
        html = re.sub(re.escape(label)+r'(?![-\w])', label.replace('v726','v727'), html)
    builds[name.replace('726','727')] = html.encode()

output.mkdir(parents=True, exist_ok=True)
for name, data in builds.items():
    destination = output / name
    if destination.resolve() != destination:
        parser.error(f'Output must not be a symlink: {name}')
    destination.write_bytes(data)
    print(destination, sha256(data).hexdigest())
