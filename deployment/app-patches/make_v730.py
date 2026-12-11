"""Build v730 from a verified v729 file: "See all reports" opens the visit report list, and the reports are shown visually."""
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
    'd5da9ff77690771c5dc835fadbeff79a9b1e26014f9685ebd199df8d5a25b964',  # offline
    '1854a2f9f4266130a11da20db7cff590fe75a184a7395a7b810e5f85d0226e75',  # community
    'b8c5f28412f2aaa8de4ce909da0981e8c384afc2d1f084ec0f92dbf62df4101e',  # member
}:
    parser.error('Expected a verified v729 build')
html = data.decode()

def swap(old, new, count=1):
    global html
    assert html.count(old) == count, (old, html.count(old))
    html = html.replace(old, new)

# There is no #areas page: the report list is on the Area page.
swap("""onclick="location.hash='#areas'">Open Visit Report Library</button>""",
     """onclick="openVisitReports()">Open Visit Report Library</button>""")
swap("""btn('button[onclick*="#areas"]','See all reports');""", """btn('button[onclick*="openVisitReports"]','See all reports');""")

here = Path(__file__).resolve().parent / 'v730'
# Visit reports: meters for the scores, the notes as quotes, and a club-by-round grid above the list.
start = html.index('<div class="ad-visit-score-grid">\n          <div class="ad-visit-score"><span>Summary</span>')
end = html.index('<details class="ad-visit-details">', start)
html = html[:start] + '${v730Scores(r)}\n        ${v730Notes(r)}\n\n        ' + html[end:]
swap('return `<details class="ad-visit-report-disclosure">\n      <summary', 'return `<details class="ad-visit-report-disclosure" data-v730-report="${esc(r.id)}">\n      <summary')
swap("""<span class="badge ${statusClass}">${esc(r.status||'Completed')}</span>""",
     """${v730SummaryBadge(r)}\n          <span class="badge ${statusClass}">${esc(r.status||'Completed')}</span>""")
swap("""          ${r.rawEml?'<span class="badge ad-source-badge">Source saved</span>':''}
          <span class="ad-report-chevron">⌄</span>
        </div>
""", """          ${r.rawEml?'<span class="badge ad-source-badge">Source saved</span>':''}
          <span class="ad-report-chevron">⌄</span>
        </div>
        ${v730Warning(r)}
""")
swap("""$('reportTable').innerHTML='<div class="empty">No AD club visit reports yet.</div>';""",
     """$('reportTable').innerHTML=v730Grid()+'<div class="empty">No AD club visit reports yet.</div>';""")
swap("""$('reportTable').innerHTML=`<div class="ad-visit-report-list collapsed-default">""",
     """$('reportTable').innerHTML=v730Grid()+`<div class="ad-visit-report-list collapsed-default">""")
swap('function renderReports() {', (here / 'reports.js').read_text() + 'function renderReports() {')

close = html.rfind('</body>')
assert close > 0 and re.fullmatch(r'</body>\s*</html>\s*', html[close:])
html = (html[:close] + """<style id="v730-style">
#area-overview .ad-report-section-title{scroll-margin-top:96px}
#area-overview .ad-report-list-card.v730-found{animation:v730-found 2.4s ease-out}
@keyframes v730-found{0%,45%{box-shadow:0 0 0 3px #f2b94b}100%{box-shadow:0 0 0 3px transparent}}
""" + (here / 'reports.css').read_text() + """</style>
<script id="v730-visit-reports">
/* Open the Area page at the visit report list, with the newest report (the first one) open. */
function openVisitReports(){
 location.hash='#area-overview';
 /* The page switches and scrolls to the top on hashchange, so wait for the list to be on screen. */
 const show=tries=>{
  const list=document.getElementById('reportTable'),title=document.querySelector('#area-overview .ad-report-section-title');
  if(!list||!title||!list.offsetParent){if(tries)setTimeout(()=>show(tries-1),100);return;}
  const newest=list.querySelector('details');
  if(newest)newest.open=true;
  title.scrollIntoView({block:'start'});
  newest?.querySelector('summary')?.focus({preventScroll:true});
  const card=list.closest('.card');
  card.classList.remove('v730-found');void card.offsetWidth;card.classList.add('v730-found');
 };
 setTimeout(()=>show(20),150);
}
</script>
""" + html[close:])

for name in ('Hello Division G! v729', 'v729-community', 'v729-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v729', 'v730'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
