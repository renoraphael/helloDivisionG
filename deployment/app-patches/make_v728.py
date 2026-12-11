"""Build v728 from a verified v727 file: the situation report deck is rebuilt on the Overview's own figures, with an app promotion slide."""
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
if args.source.resolve() == args.output.resolve() or args.output.resolve().is_relative_to(root / 'docs'):
    parser.error('Use a separate private output path')
if sha256(data).hexdigest() not in {
    'f1b57ca72d6f68936168bec7e0ea6ecb5d188c7e193fbcc858c86b259d7aea9b',  # offline
    '516df25b1977375663b3c4ea99251a0932dd53aa36e4699c68c727d58a3ac6a3',  # community
    '8b86b0d85d8f80a4c8ecbcf78e731a0a60c55b26a5e7cf30a4d2f9b2ade506e9',  # member
}:
    parser.error('Expected a verified v727 build')
html = data.decode()

def swap(old, new, count=1):
    global html
    assert html.count(old) == count, (old, html.count(old))
    html = html.replace(old, new)

# The Overview's own calculations, made readable by the deck.
# 1. KPI cards: one function (optionally for one Area) feeds both the Overview and the slides.
swap("""function renderKpis() {
  const clubs=db.clubs;""", """function hdgOverviewKpis(area) {
  const clubs=area?db.clubs.filter(c=>c.area===area):db.clubs;
  const tiSnap=tiMembershipPaymentsSnapshot();
  const ti=area?tiSnap.areas?.[area]:tiSnap.division;""")
swap("const baseClubs=Math.max(1,n(db.settings?.divisionBaseClubs)||clubs.length||1);",
     "const baseClubs=Math.max(1,area?clubs.length:(n(db.settings?.divisionBaseClubs)||clubs.length||1));")
start = html.index('function hdgOverviewKpis(area) {')
end = html.index("  $('kpiGrid').innerHTML=cards.map(", start)
block = html[start:end]
assert block.count('tiMembershipPaymentsSnapshot().division.') >= 5
block = block.replace('tiMembershipPaymentsSnapshot().division.', 'ti?.')
block = block.replace("sub:'Division G clubs tracked'", "sub:area?`Area ${area} clubs tracked`:'Division G clubs tracked'")
block = block.replace('value:ti?.total,', "value:ti?.total??'—',")
block = block.replace('${ti?.renewalTotal} renewal payments · ${ti?.new} new', '${ti?.renewalTotal??0} renewal payments · ${ti?.new??0} new')
block = block.replace('pct(ti?.renewalTotal,Math.max(1,ti?.total))', 'pct(ti?.renewalTotal||0,Math.max(1,ti?.total||0))')
html = html[:start] + block + "  return cards;\n}\nfunction renderKpis() {\n  const cards=hdgOverviewKpis();\n" + html[end:]
# 2. "Needs attention" list and wording.
swap("""function attention(d){
 const items=""", """function attentionList(d){
 const items=""")
swap(""" const tone=p=>p.kind==='risk'?'red':p.kind==='recovery'?'gold':'accent';
 const rows=items.map(""", """ return {items,fact};
}
window.__v728Attention=()=>{const d=data();return {d,...attentionList(d)};};
function attention(d){
 const {items,fact}=attentionList(d);
 const tone=p=>p.kind==='risk'?'red':p.kind==='recovery'?'gold':'accent';
 const rows=items.map(""")
# 3. Renewal outlook figures and 4. TLI credit groups.
swap("const chips=f=>[['Paid in Oct'", "window.__v728Renewal=figures;\nconst chips=f=>[['Paid in Oct'")
swap("const needs=r=>(r.n1===1&&r.n2===1)", "window.__v728Tli=()=>({g:groups(),NEED});\nconst needs=r=>(r.n1===1&&r.n2===1)")

# Club award thresholds in one function, so the deck asks the same engine clubRecognition uses (v721 rule, unchanged).
swap("""  let level = 'Not qualified';
  if (standing && csp && members >= 25 && goals >= 10) level = 'Smedley Distinguished';
  else if (standing && csp && members >= 20 && goals >= 9) level = "President's Distinguished";
  else if (standing && csp && ((members >= 20) || net >= 5) && goals >= 7) level = 'Select Distinguished';
  else if (standing && csp && ((members >= 20) || net >= 3) && goals >= 5) level = 'Distinguished';
  return {members, net, goals, csp, cspStatus, standing, level, distinguished:level !== 'Not qualified'};
}""", """  const level = hdgClubAwardLevel(members, net, goals, csp);
  return {members, net, goals, csp, cspStatus, standing, level, distinguished:level !== 'Not qualified'};
}
function hdgClubAwardLevel(members, net, goals, csp) {
  const standing = members >= 8;
  if (standing && csp && members >= 25 && goals >= 10) return 'Smedley Distinguished';
  if (standing && csp && members >= 20 && goals >= 9) return "President's Distinguished";
  if (standing && csp && ((members >= 20) || net >= 5) && goals >= 7) return 'Select Distinguished';
  if (standing && csp && ((members >= 20) || net >= 3) && goals >= 5) return 'Distinguished';
  return 'Not qualified';
}""")

# Ways to open the promotion slide on its own.
swap("""              <span>Open the council presentation</span>
            </button>""", """              <span>Open the council presentation</span>
            </button>
            <button onclick="hdgOpenPromo();this.closest('details').removeAttribute('open')" type="button">
              <strong>App promo slide</strong>
              <span>Show Hello Division G on desktop and iPhone</span>
            </button>""")
swap('<button class="btn primary" onclick="openPresentation()" type="button">Start Presentation</button>',
     '<button class="btn primary" onclick="openPresentation()" type="button">Start Presentation</button>\n        <button class="btn ghost" onclick="hdgOpenPromo()" type="button">App promo slide</button>')

close = html.rfind('</body>')
assert close > 0 and re.fullmatch(r'</body>\s*</html>\s*', html[close:])
html = (html[:close] + '<style id="v728-deck-style">\n' + (patches / 'v728' / 'deck.css').read_text() + '</style>\n'
        + '<script id="v728-deck">\n' + (patches / 'v728' / 'deck.js').read_text() + '</script>\n'
        + '<script id="v728-makassar-takeover">\n' + (patches / 'v728' / 'takeover.js').read_text() + '</script>\n' + html[close:])

for name in ('Hello Division G! v727', 'v727-community', 'v727-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v727', 'v728'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
