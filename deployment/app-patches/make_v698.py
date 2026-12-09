"""Build v698 from verified v697 files with official CSP reporting."""
import json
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
if args.source.resolve()==args.output.resolve() or args.output.resolve().is_relative_to(root/'docs'):
    parser.error('Use a separate private output path')
if sha256(data).hexdigest() not in {
    'd188ebf59b74d3beee0b29b96847d2b3cc52738cca98bec3517d92bfada6cf23',
    'b320cb8d169008a7c058502e6e8366a5385d29e6f1b39aeb3e74fec6380542dc',
    'e34a4ba897961d7cf35d5fc343cf85bd86db4dd1f63d98719f98fd0a27e05fe1',
}:
    parser.error('Expected a verified v697 build')
html = data.decode()

def once(old, new):
    global html
    if html.count(old) != 1:
        raise ValueError('Unexpected app source: '+old[:60])
    html = html.replace(old, new)


snapshot = json.loads((root/'docs/dcp-report.json').read_text())
html, count = re.subn(r'^ const embedded = \{[^\n]+\};$', ' const embedded = '+json.dumps(snapshot, separators=(',', ':'))+';', html, flags=re.M)
assert count == 1
once(' let report = embedded;', ''' let report = embedded;
 window.hdgOfficialCsp=(number,year)=>{
  const credit=report.clubs[number]?.cspSubmitted;
  return year===report.year && typeof credit==='boolean' ? {credit,date:report.date} : null;
 };''')
once('[c.goals,c.members,c.growth].every(Number.isInteger)', "typeof c.cspSubmitted==='boolean' && [c.goals,c.members,c.growth].every(Number.isInteger)")
once('  const credit = useReport ?', '  let credit = useReport ?')
once('  const asOf = useReport ?', '  let asOf = useReport ?')
once("  if (credit === true) return", """  const daily=window.hdgOfficialCsp?.(clubNumber,year);
  if(daily && daily.date>=asOf){credit=daily.credit;asOf=daily.date;}
  if (credit === true) return""")
once('function clubRecognitionTotals(clubs)', '''function clubCspSubmissionBadge(c){
  const {state,label}=clubCspRecognitionStatus(c);
  const submitted=state==='credited', missed=state==='missed';
  return '<span class="badge '+(submitted?'csp-yes':'csp-no')+'">'+(submitted?'Submitted':missed?'Not submitted':label)+'</span>';
}
function clubRecognitionTotals(clubs)''')
once('''${c.cspSubmitted?'<span class="badge csp-yes">Submitted</span>':'<span class="badge csp-no">Not submitted</span>'}''','${clubCspSubmissionBadge(c)}')
once("${c.cspSubmitted ? 'Yes' : 'No'}",'${clubCspSubmissionBadge(c)}')
html=html.replace('c=>c.cspSubmitted)', "c=>clubCspRecognitionStatus(c).state==='credited')")
html=html.replace('return c.cspSubmitted;', "return clubCspRecognitionStatus(c).state==='credited';")
once('if(c.cspSubmitted) score+=.4;', "if(clubCspRecognitionStatus(c).state==='credited') score+=.4;")
once(' function refreshViews(){', """ function refreshViews(){
  if(document.querySelector('#areaOverviewTable .area-performance-block'))renderAreaOverview();
  if(document.querySelector('#clubHealthTable table'))renderClubHealthTable();""")
for name in ('Hello Division G! v697','v697-community','v697-member'):
    html=html.replace(name,name.replace('v697','v698'))
args.output.write_text(html)
