"""Build v733 from a verified v732 file: Sarawak is drawn as two divisions, D and S, on the District 87 map and the training deck (owner's Sarawak administrative map)."""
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
    'd34b35dd56a8da25f98160d96285848dedd1e6fd7b4ce8bb614df8fd3b605a75',  # offline
    'dd7ccb4b25d85883a234c689ed583fac2acc6ad7a635c81f6d1ea9241ffc1e87',  # community
    'b3ccc6280114df73a74b53f5742bcc3ad98a9168d9b8c8ce7d004da6b5db2a06',  # member
}:
    parser.error('Expected a verified v732 build')
html = data.decode()
here = Path(__file__).resolve().parent / 'v733'

def swap(old, new):
    global html
    assert html.count(old) == 1, (html.count(old), old[:80])
    html = html.replace(old, new)

# the owner's Sarawak map: D and S change, everything else is byte-identical
geo = (here / 'geo.json').read_text().strip()
assert '</' not in geo
a = html.index('<script id="hdg-d87-geo" type="application/json">') + len('<script id="hdg-d87-geo" type="application/json">')
b = html.index('</script>', a)
html = html[:a] + geo + html[b:]

swap("K:'#C9A23A'}", "K:'#C9A23A',D:'#8B67BE',S:'#D0607C'}")
# Divisions view: two solid areas, no stripes
swap("+d87Path('DS','url(#d87-ds)',g.div.D+g.div.S);", "+d87Path('D',D87_COL.D,g.div.D)+d87Path('S',D87_COL.S,g.div.S);")
swap('<defs><pattern id="d87-ds" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="14" height="14" fill="#8B67BE"/><rect width="7" height="14" fill="#D0607C"/></pattern></defs>', '')
swap("['M','Division M','All Sumatra · HQ Medan',D87_COL.M],['J','Division J','Jakarta · Banten · West Java',D87_COL.J],['G','Division G','Rest of Indonesia · Timor-Leste',D87_COL.G],['DS','Divisions D & S','Sarawak, shown as one area',null],['K','Division K','Sabah · Labuan · Brunei',D87_COL.K]]", "['D','Division D','Kuching · Bintulu · Miri · Kapit',D87_COL.D],['G','Division G','Rest of Indonesia · Timor-Leste',D87_COL.G],['J','Division J','Jakarta · Banten · West Java',D87_COL.J],['K','Division K','Sabah · Labuan · Brunei',D87_COL.K],['M','Division M','All Sumatra · HQ Medan',D87_COL.M],['S','Division S','Sibu · Mukah · Sarikei',D87_COL.S]]")
#"['D','Division D','Kuching · Bintulu · Miri · Kapit',D87_COL.D],['S','Division S','Sibu · Mukah · Sarikei',D87_COL.S],")
swap("L(470,110,740,225,'Divisions D &amp; S','Sarawak, shown as one area','#8B67BE')", "L(380,120,665,245,'Division D','Kuching · Bintulu · Miri · Kapit',D87_COL.D)+L(640,45,735,225,'Division S','Sibu · Mukah · Sarikei',D87_COL.S)")
swap("<i style=\"${col?`background:${col}`:'background:repeating-linear-gradient(45deg,#8B67BE 0 4px,#D0607C 4px 8px)'}\"></i>", "<i style=\"background:${col}\"></i>")
swap(" Sarawak is shown as one area, Divisions D &amp; S, because the line between them has not been surveyed.", "")
# training deck
swap("['DS','Divisions D & S','Sarawak, one area'],", "['D','Division D','Kuching · Bintulu · Miri · Kapit'],['S','Division S','Sibu · Mukah · Sarikei'],")
swap("District 87 has six divisions: M, J, G, D, S and K", "District 87 has six divisions: D, G, J, K, M and S")
_k = {'M': "['M','Division M','All Sumatra']", 'J': "['J','Division J','Jakarta · Banten · West Java']", 'G': "['G','Division G','Rest of Indonesia · Timor-Leste']", 'D': "['D','Division D','Kuching · Bintulu · Miri · Kapit']", 'S': "['S','Division S','Sibu · Mukah · Sarikei']", 'K': "['K','Division K','Sabah · Labuan · Brunei']"}
swap("const key=[" + ",".join(_k[x] for x in 'MJGDSK') + "];", "const key=[" + ",".join(_k[x] for x in 'DGJKMS') + "];")
swap("const swatch=k=>k==='DS'?'background:repeating-linear-gradient(45deg,#8B67BE 0 5px,#D0607C 5px 10px)':`background:${D87_COL[k]}`;", "const swatch=k=>`background:${D87_COL[k]}`;")
swap("+path('url(#ds)',g.div.D+g.div.S)", "+path(D87_COL.D,g.div.D)+path(D87_COL.S,g.div.S)")
swap('<defs><pattern id="ds" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="14" height="14" fill="#8B67BE"/><rect width="7" height="14" fill="#D0607C"/></pattern></defs>', '')
swap('<div class="v732-fine v732-note">D and S share Sarawak; the line between them isn’t drawn yet.</div>', '')
for gone in ('shown as one area', 'has not been surveyed', 'share Sarawak', 'd87-ds'):
    assert gone not in html, gone

close = html.rfind('</body>')
assert close > 0 and re.fullmatch(r'</body>\s*</html>\s*', html[close:])
html = html[:close] + '<style id="v733-deck">\n' + (here / 'deck.css').read_text() + '</style>\n' + html[close:]

for name in ('Hello Division G! v732', 'v732-community', 'v732-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v732', 'v733'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
