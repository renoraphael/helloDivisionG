"""Build v735 from a verified v734 file: map colours are re-chosen: divisions (G Division G blue, D lighter blue, M teal, K red, S yellow, J orange) and countries (Indonesia red, Malaysia blue, Brunei yellow, Timor-Leste unchanged)."""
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
    'a8176bdb968807951971cca39764f932a459431e906bd144fcf4b29861ef5c6a',  # offline
    '3d88d7feab407f3ff60ef510a860306b039c5604f21c66eddbc842097560f950',  # community
    '7eb0198ea946952abb6076770c96b423aa8c4eb7e3cab8b7e61291e2209f739b',  # member
}:
    parser.error('Expected a verified v734 build')
html = data.decode()

old = "ID:'#C9574A',MY:'#4E5FA8',BN:'#D4A03A',TL:'#2E9C8C',M:'#4C80C2',J:'#E08A4B',G:'#2E9C8C',K:'#C9A23A',D:'#8B67BE',S:'#D0607C'}"
# countries: Indonesia red (flag), Malaysia blue (Jalur Gemilang), Brunei yellow; Timor-Leste keeps its teal until the owner picks one
new = "ID:'#D83A3A',MY:'#3558C8',BN:'#F2C230',TL:'#2E9C8C',M:'#2E9C8C',J:'#E08A4B',G:'#2F80ED',K:'#D1453B',D:'#8DBBEA',S:'#E8B923'}"
assert html.count(old) == 1
html = html.replace(old, new)
for name in ('Hello Division G! v734', 'v734-community', 'v734-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v734', 'v735'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
