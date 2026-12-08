"""Build private v689 from a verified v688 file.

v689 (owner request 9 December 2026): the agenda's "already given" warning no longer counts the meeting being
edited. It compared against a data-meeting-date attribute the agenda editor never has, so every saved agenda
warned about its own speeches. Only deployment/speech-records.js changes."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
import re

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
    'dbb1d1c4e1056f1c484e490c6317cc2eb26350f7ac881804b81a9a03c65f8357',  # offline
    'd02e44ec116228bf3e14293a4924a1fffb4454c1cff2776ba79aae3ad4a87058',  # community
    'fc85c4c1e39b49184bc8539842fba09b368abdb691a937366568ea94fff1d271',  # member
}:
    parser.error('Expected a verified v688 build')
html = data.decode()

# Hosted builds carry the speech records script: replace it with the corrected one.
sp = (root/'deployment/speech-records.js').read_text()
assert '</script' not in sp.lower()
m = re.search(r'<script id="hdg-speech-records">.*?</script>', html, re.S)
if m:
    html = html[:m.start()] + '<script id="hdg-speech-records">' + sp + '</script>' + html[m.end():]

for name in ('Hello Division G! v688','v688-community','v688-member'):
    html = html.replace(name, name.replace('v688','v689'))
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
