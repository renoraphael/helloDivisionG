"""Build private v691 from a verified v690 file.

v691 (owner request 9 December 2026), Bali Speakers Club slides: the Timer's Report closes the General
Evaluation session as its own slide instead of being one of the GE speakers; Hall of Fame awards and the next
theme reveal step by step on one layout (app-patches/v691)."""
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
    'd657057fdb1a2f27e247a708f7d9737e59252e1248b52d8fa9b014c4a0a93926',  # offline
    '69aea43db26a0e37507d6787b2b5092bdabc94847044d80b11cfc10ca87634e7',  # community
    '5da691789396df213d4a31f7dbf570ef43a9cbffc60037feaf2f74337a06128b',  # member
}:
    parser.error('Expected a verified v690 build')
html = data.decode()

def swap(old, new):
    global html
    assert html.count(old) == 1, old
    html = html.replace(old, new)

branches = (patches/'v691/bsc-reveal-branches.js').read_text()
assert '</script' not in branches.lower()
swap("}else if(layout==='hall-category'){", branches + " }else if(layout==='hall-category'){")
plain = "layout==='welcome'||layout==='group-photo'"
reveal = plain + "||layout==='hall-reveal'||layout==='theme-reveal'"
swap("${"+plain+"?'':mark}", "${"+reveal+"?'':mark}")
swap("${body}${"+plain+"?'':text(", "${body}${"+reveal+"?'':text(")

for sid, path in (('v691-bsc-ge-timer','v691/bsc-ge-timer.js'),('v691-bsc-reveals','v691/bsc-reveals.js')):
    js = (patches/path).read_text()
    assert '</script' not in js.lower()
    close = html.rfind('</body>')
    assert close > 0
    html = html[:close] + f'<script id="{sid}">\n{js}</script>\n' + html[close:]

for name in ('Hello Division G! v690','v690-community','v690-member'):
    html = html.replace(name, name.replace('v690','v691'))
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
