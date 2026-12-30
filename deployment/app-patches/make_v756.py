"""Build v756 from the released v754 offline or community file.
v756 is the sign-in speed release (owner approved 30 Dec 2026). The app itself is unchanged from v754 apart from its
version name; the work is on the website (docs/cloud-sync.js, docs/cloud-sync.css, docs/index.html) and in the release
step deployment/app-patches/speed_build.py, which is run on the community output of this script.
v755 (Tasks & projects) was not released yet; it is rebuilt on this file's community output and released as v757.
Usage: python3 make_v756.py <released v754 offline or community file> <private output path>"""
import argparse, re
from hashlib import sha256
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
data = args.source.read_bytes()
if args.source.resolve() == args.output.resolve() or args.output.resolve().is_relative_to(root / 'docs'):
    parser.error('Use a separate private output path')
KNOWN = ('63d74e38f6eb', '665ea0ed2149')  # offline, community
if not sha256(data).hexdigest().startswith(KNOWN):
    parser.error('Expected the released v754 offline or community build')
html = data.decode()
for name in ('Hello Division G! v754', 'v754-community'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v754', 'v756'), html)
assert 'Hello Division G! v756' in html and 'Hello Division G! v754' not in html
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
