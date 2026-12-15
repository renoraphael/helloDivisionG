"""Build v736 from a verified v735 file: Timor-Leste orange on the Countries map; the District Officer Training deck gets fewer words and tighter spacing (slides 6 and 9) and its Hello Division G and app promo pages are merged."""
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
    '7b5708ee812ebbee5a680cf0bfd0c09a3908b90c29a8d8d4839192d11df2311a',  # offline
    '7a7be1e62616cdf83ae0c4832ce2fab945c820ce54bb76cfbd81f00a0beb9d19',  # community
    'ab37798d73c40fc51b9d9530814d45d093e6af0dc08b0d2e0da6930aaded06f8',  # member
}:
    parser.error('Expected a verified v735 build')
html = data.decode()

old = "TL:'#2E9C8C',M:"
assert html.count(old) == 1
html = html.replace(old, "TL:'#F08A24',M:")

# training deck: fewer words, tighter spacing (slides 6 and 9)
def swap(old, new):
    global html
    assert html.count(old) == 1, (html.count(old), old[:90])
    html = html.replace(old, new)
swap('<div><div class="v728-strong">${E(x.t)}</div><div class="v728-dim">${E(x.s)}</div></div></div>`).join(\'\')', '<div class="v728-strong">${E(x.t)}</div></div>`).join(\'\')')
swap("`${risk.length===1?'club is':'clubs are'} at suspension risk`", "`${risk.length===1?'club':'clubs'} at suspension risk`")
swap("`${recov.length===1?'club needs':'clubs need'} membership recovery`", "`${recov.length===1?'club':'clubs'} to recover membership`")
swap("'July members still to renew for March 2027'", "'members still to renew for March'")
swap("`between our westernmost and easternmost club cities`", "`${geo.west.label} to ${geo.east.label}`")
swap("`possible new ${fresh.length===1?'club':'clubs'} in the pipeline`", "`possible new ${fresh.length===1?'club':'clubs'}`")
swap("`${reach.length+done.length===1?'club is':'clubs are'} Distinguished or within reach`", "`${reach.length+done.length===1?'club':'clubs'} Distinguished or close`")
swap("`${tli.earned.length+tli.almost.length===1?'club has':'clubs have'} earned or are close to TLI credit`", "`${tli.earned.length+tli.almost.length===1?'club':'clubs'} with TLI credit or close`")
swap("`online ${places.online.length===1?'club reaches':'clubs reach'} members beyond the islands`", "`online ${places.online.length===1?'club':'clubs'}`")
swap("${l.slice(0,3).map(r=>`<div class=\"v728-dim\">${E(r.name)} · ${E(r.fact)}</div>`).join('')}${l.length>3?`<div class=\"v728-dim\">+${l.length-3} more</div>`:''}", "${l.length?`<div class=\"v728-dim\">${l.slice(0,3).map(r=>E(r.name)).join(' · ')}${l.length>3?` · +${l.length-3}`:''}</div>`:''}")
# training deck: the "Hello Division G!" page and the app promo page become one page (access steps on the promo)
a = html.index(" /* 9. Hello Division G */")
b = html.index(" out.push(promo(),withTagline(")
assert html.count(" /* 9. Hello Division G */") == 1 and a < b
html = html[:a] + html[b:]
swap(" out.push(promo(),withTagline(", " const access=`<div class=\"v732-getit\"><span class=\"v728-label\">Get access</span><span><b>1</b> Open <strong class=\"v732-url\">${E(HDG_SITE)}</strong></span><span><b>2</b> Create your account</span><span><b>3</b> Opens once approved, by role</span></div>`;\n out.push((p=>({...p,html:p.html.replace('<div class=\"v728-fine\">',access+'<div class=\"v728-fine\">')}))(promo()),withTagline(")

# slide 6: unit ("km") set small so the number column fits its content; slide 7: five appointees in one row
swap('<div class=\"v732-bn\">${E(x.n)}</div>', '<div class=\"v732-bn\">${E(x.n).replace(/ km$/,\'<small class=\"v732-unit\"> km</small>\')}</div>')
swap("divTeam.length>6?4:Math.max(1,Math.min(4,divTeam.length))", "divTeam.length>6?4:divTeam.length===6?3:Math.max(1,Math.min(5,divTeam.length))")
# slide 11: footer strip like the other slides; the sample-data note moves under the laptop, clear of the controls
swap("${d.kind==='page'?`<img class=\"v732-corner\"", "${d.kind==='page'||d.footer?`<img class=\"v732-corner\"")
swap("p.html.replace('<div class=\"v728-fine\">',access+'<div class=\"v728-fine\">')", "p.html.replace('<div class=\"v728-fine\">',access+'<div class=\"v728-fine v732-pfine\">'),footer:true")

close = html.rfind('</body>')
assert close > 0 and re.fullmatch(r'</body>\s*</html>\s*', html[close:])
html = html[:close] + '<style id="v736-tidy">\n' + (Path(__file__).resolve().parent / 'v736' / 'tidy.css').read_text() + '</style>\n' + html[close:]

for name in ('Hello Division G! v735', 'v735-community', 'v735-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v735', 'v736'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
