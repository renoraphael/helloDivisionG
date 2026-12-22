"""Build v744 from a verified v743 file: Situation report slides 3-5 are content-sized and centred (roomier cards and rows, 14px pills), and slide 5 (Membership and renewal) is rewritten in plain words from the same data. Earlier v743 notes: the Situation report's six KPI cards are laid out top-down with even padding, centred, and each has an icon beside its label (the "Renewed until Mar 2027" label is one uppercase label); the area progress table shows one elongated pill per club instead of a thin bar. Run once per build (offline, community; the member build joins when a v742 member build exists)."""
import re
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

parser = ArgumentParser(description=__doc__)
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
here = Path(__file__).resolve().parent
data = args.source.read_bytes()
if args.source.resolve() == args.output.resolve() or args.output.resolve().is_relative_to(root / 'docs'):
    parser.error('Use a separate private output path')
KNOWN = ('7f8eb4e673ab', 'b2a4db1f03d9')  # offline, community (released v743); add the member hash once a v743 member build exists
if not sha256(data).hexdigest().startswith(KNOWN):
    parser.error('Expected a verified v743 build')
html = data.decode()

def swap(old, new):
    global html
    assert html.count(old) == 1, (html.count(old), old[:100])
    html = html.replace(old, new)

# 1. Slide 4: marker class so its table and note are centred and roomier
swap("'v728-tall')\n  +`<div class=\"v728-note\">Detailed Round 1 reports", "'v728-tall v744-fit')\n  +`<div class=\"v728-note v744-note\">Detailed Round 1 reports")

# 2. Slide 5: plain-words rewrite, generated from the same data (term names follow the renewal deadline in hdgDeadlines)
a = html.index("out.push(slide('Membership and renewal',`${mar} of ${ren.base} July members")
b = html.index("Compared with 1 July members.</div>'));", a) + len("Compared with 1 July members.</div>'));")
new = r"""const MN=['January','February','March','April','May','June','July','August','September','October','November','December'],rm=+hdgDeadlines().renewal.slice(5,7),mn=k=>MN[((k%12)+12)%12],
  t1=`${mn(rm-6)}–${mn(rm-1)}`,t2=`${mn(rm)}–${mn(rm+5)}`,s3=t=>t.split('–').map(x=>x.slice(0,3)).join('–'),dirOf=code=>((db.areas||[]).find(x=>x.code===code)||{}).director||'';
 out.push(slide('Membership and renewal',`${P(mar,ren.base)}% of members have renewed for the ${t1} term`,
  `<div class="v728-tiles v728-3 v744-ren">${tile({label:`Clubs that paid ${mn(rm-6)} dues`,value:`${ren.paid} of ${ren.total}`,sub:'clubs',tone:'green'})}${tile({label:`Already renewed for ${t2}`,value:`${ren.sep}`,sub:`members · ${P(ren.sep,ren.base)}% of the 1 July roster`,tone:'accent'})}${tile({label:'Clubs with 8+ early renewals',value:`${ren.ready} of ${ren.total}`,sub:`already safe for the ${mn(rm)} term`,tone:'teal'})}</div>`
  +table('1.3fr 2.4fr 2.4fr 1.5fr',['Area',`Renewed · ${s3(t1)}`,`Renewed early · ${s3(t2)}`,'Clubs with 8+ early'],ren.areas.map(a=>[name(a.code,dirOf(a.code)),ratio(a.mar,a.base),ratio(a.sep,a.base,'accent'),`<div class="v728-strong">${a.ready} of ${a.n}</div>`]),'v728-tall v744-fit v744-s5')
  +`<div class="v728-note v744-note">${t2} renewals usually come in during ${mn(rm-1)} and ${mn(rm)}, so low numbers now are expected. Percentages compare with the 1 July roster.</div>`,`${mar} of the ${ren.base} members on the 1 July roster`));"""
html = html[:a] + new + html[b:]

close = html.rfind('</body>')
assert close > 0 and re.fullmatch(r'</body>\s*</html>\s*', html[close:])
html = html[:close] + '<style id="v744-situation-style">\n' + (here / 'v744' / 'situation.css').read_text() + '</style>\n' + html[close:]

for name in ('Hello Division G! v743', 'v743-community', 'v743-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v743', 'v744'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
