"""Build v730 from a verified v729 file: "See all reports" opens the visit report list, the reports are shown visually, importing and adding them is simpler, and the Area and Clubs pages share one design and one club model."""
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
# Visit reports: meters for the scores and the notes as quotes.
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
swap('function renderReports() {', (here / 'reports.js').read_text() + (here / 'observations.js').read_text() + 'function renderReports() {')

# Import box: one row. The by-hand form hides behind a small link.
start = html.index('<div class="ad-inbox" id="adVisitInbox">')
end = html.index('<details class="editor-disclosure" id="adReportEditor"', start)
html = html[:start] + """<div class="ad-inbox" id="adVisitInbox">
        <input id="adVisitEmailInput" type="file" accept=".eml,message/rfc822" multiple hidden />
        <div class="ad-import-drop" id="adVisitDropZone">
          <span>Drop Toastmasters visit emails (.eml) here or</span>
          <button class="btn primary" type="button" onclick="$('adVisitEmailInput').click()">Choose files</button>
        </div>
        <div class="v730-inbox-foot">
          <div id="adVisitImportStatus"></div>
          <button class="v730-link" type="button" onclick="downloadVisitReportArchive()">Download report archive</button>
        </div>
      </div>

      """ + html[end:]
start = html.index('<details class="editor-disclosure" id="adReportEditor"')
end = html.index('<form id="reportForm">', start)
html = html[:start] + """<details id="adReportEditor" ontoggle="if(!this.open&&document.getElementById('reportId').value)resetVisitReportForm()">
        <summary><span id="v730FormTitle">Add a report by hand</span></summary>
          <div class="card">
            """ + html[end:]
swap("""                <button class="btn" type="button" onclick="resetVisitReportForm()">Clear</button>
              </div>
            </form>
          </div>
        </div>
      </details>""", """                <button class="btn" type="button" onclick="resetVisitReportForm()">Clear</button>
              </div>
            </form>
          </div>
      </details>""")

RATINGS = ['Needs Support', 'Improvement Recommended', 'Below Expectations', 'Meets Expectations', 'Exceeds Expectations', 'Far Exceeds Expectations']
MEETING = ['Needs Support', 'Improvement Recommended', 'Meets Expectations', 'Great', 'Exceptional']
CONCERNS = ['Major Concerns', 'Moderate Concerns', 'Minor Concerns', 'No Concerns']
for field, placeholder, words in (('reportSummaryScore', 'Exceeds Expectation', RATINGS), ('reportMeetingScore', 'Great', MEETING),
        ('reportExperienceScore', 'Exceptional', MEETING), ('reportSupportScore', 'Exceeds Expectations', RATINGS),
        ('reportConcernsScore', 'No Concerns', CONCERNS)):
    swap(f'<input id="{field}" placeholder="{placeholder}"/>',
         f'<select id="{field}"><option value="">Not recorded</option>' + ''.join(f'<option>{w}</option>' for w in words) + '</select>')
swap('<label>Visit conducted by / member ID</label><input id="reportConductedBy" placeholder="Name or member ID"/>',
     '<label>Area Director (name or member ID)</label><input id="reportConductedBy"/>')
swap("""                <div class="field span2"><label>Top goals / next 6 months</label>""", """              </div>
              <details id="v730FormMore"><summary>More details</summary>
              <div class="form-grid">
                <div class="field span2"><label>Top goals / next 6 months</label>""")
swap("""<textarea id="reportConcernsNotes"></textarea></div>
              </div>""", """<textarea id="reportConcernsNotes"></textarea></div>
              </div>
              </details>""")

swap("""  if($('reportStatus')) $('reportStatus').value='Completed';
}
function editVisitReport(id){""", """  if($('reportStatus')) $('reportStatus').value='Completed';
  ['reportSummaryScore','reportMeetingScore','reportExperienceScore','reportSupportScore','reportConcernsScore'].forEach(id=>v730SetScore(id,''));
  v730FormState(false);
}
function editVisitReport(id){""")
for field, key in (('reportSummaryScore', 'summaryScore'), ('reportMeetingScore', 'meetingObservationScore'),
        ('reportExperienceScore', 'clubExperienceScore'), ('reportSupportScore', 'clubSupportScore'), ('reportConcernsScore', 'clubConcernsScore')):
    swap(f"$('{field}').value=r.{key}||'';", f"v730SetScore('{field}',r.{key});")
# An imported report's section text stays in its full details; editing no longer copies it into the notes.
swap("$('reportObservations').value=r.observations||r.sections?.meetingObservation||'';", "$('reportObservations').value=r.observations||'';")
swap("$('reportConcernsNotes').value=r.concernsNotes||r.sections?.clubConcerns||'';", "$('reportConcernsNotes').value=r.concernsNotes||'';")
swap("""  window.scrollTo({top:$('adReportEditor')?.offsetTop||0,behavior:'smooth'});""",
     """  v730FormState(true);
  $('adReportEditor')?.scrollIntoView({block:'start'});""")
# Saving an edit keeps what the form has no field for (report start date, events planned).
swap("""  const report={
    id,type:'clubVisit',area:club.area""", """  const report={
    ...previous,
    id,type:'clubVisit',area:club.area""")

# Import result: just the chips.
swap("""  return `<div>Processed ${total} file${total===1?'':'s'}.</div>
    <div class="ad-import-result">""", """  return `<div class="ad-import-result">""")
swap("""  resetVisitReportForm();
  saveData();""", """  resetVisitReportForm();
  if($('adReportEditor'))$('adReportEditor').open=false;
  saveData();""")
swap('function resetVisitReportForm(){', (here / 'inbox.js').read_text() + 'function resetVisitReportForm(){')

# Parts 4-7: Area and Clubs pages are one design drawn from one club-row model (v730/clubs.js).
def cut(start, end, new):
    global html
    assert html.count(start) == 1 and html.count(end) == 1, (start, end)
    a, b = html.index(start), html.index(end)
    assert a < b, (start, end)
    html = html[:a] + new + html[b:]

cut('function renderClubTable() {', 'function renderAreas(){', (here / 'clubs.js').read_text() + '\n')
cut('function renderAreaOverview(){', 'function splitFutureLeaderEntries(value){', "function renderAreaOverview(){ hdgDrawPage('area'); }\n\n\n")
swap("return {tliEnd:'2027-02-28',", "return {tliEnd:'2027-02-28', visitR1:'2026-11-30',")
# The deck uses the same award outlook.
cut("const AWARDS=['Distinguished',", 'const dcpSource=clubs=>{',
    'const AWARDS=HDG_AWARDS,rank=hdgAwardRank,clubOutlook=hdgClubOutlook;\n'
    'const goalsFor=r=>{for(let g=0;g<=10;g++)if(rank(hdgClubAwardLevel(1000,1000,g,true))>=r)return g;return 10;};\n'
    'const membersFor=(m,net,r)=>{for(let k=0;k<=60;k++)if(rank(hdgClubAwardLevel(m+k,net+k,goalsFor(r),true))>=r)return k;return 60;};\n')
swap("if(document.querySelector('#areaOverviewTable .area-performance-block'))renderAreaOverview();",
     "if(document.querySelector('#areaOverviewTable .hdg-table'))renderAreaOverview();\n  if(document.querySelector('#clubTable .hdg-table'))renderClubTable();")
# The club editor opens under the club's row, as it did under a table row.
swap("return trig.closest(ANCHOR_SEL)||", "return trig.closest('.hdg-row')||trig.closest(ANCHOR_SEL)||")
# The new tiles are the Overview's stat cards: its card styles now cover them too (style blocks only, never scripts).
def share_cards(block):
    return re.sub(r'#overview (?=\.kpi-|\.tone-|\.card[:\.{ ,])', ':is(#overview,.hdg-stats) ', block.group(0))
html, shared = re.subn(r'<style[^>]*>.*?</style>', share_cards, html, flags=re.S)
assert html.count(':is(#overview,.hdg-stats) .kpi-card') > 10
# A club's location in its profile keeps each name whole.
swap("<span>Location</span><strong>${esc([c.city,c.island].filter(Boolean).join(' · ')||'Not set')}</strong>",
     "<span>Location</span><strong>${[c.city,c.island].filter(Boolean).map(x=>`<span style=\"white-space:nowrap;display:inline\">${esc(x)}</span>`).join(' · ')||'Not set'}</strong>")
# The club profile shows the same member figure as the Area and Clubs pages.
swap('''  const current=currentClubMemberCount(c);
  const marPct''', '''  const current=clubRecognition(c).members;
  const marPct''')
swap('<span>Current members</span><strong>${currentClubMemberCount(c)}</strong>', '<span>Current members</span><strong>${clubRecognition(c).members}</strong>')
# One header, filter bar and table shell on both pages.
shell = lambda page, body: (f'<div class="hdg-page" id="{page}"><div class="hdg-head"></div><div class="hdg-tools no-print"></div>'
                            f'<div id="{body}"></div><p class="hdg-foot"></p></div>')
a = html.index('<div class="area-overview-hero">')
b = html.index('<div id="areaOverviewTable"></div>', a)
b = html.index('</div>', b + len('<div id="areaOverviewTable"></div>')) + len('</div>')
assert html.count('<div class="area-overview-hero">') == 1 and 'Toastmasters dashboard snapshot' in html[a:b] and b - a < 900, (a, b)
html = html[:a] + shell('hdgAreaPage', 'areaOverviewTable') + html[b:]
a = html.index('<div class="section-title"><h2>Club Database</h2></div>')
b = html.index('<div id="clubTable"></div>', a)
b = html.index('</div>', b + len('<div id="clubTable"></div>')) + len('</div>')
old = html[a:b]
assert b - a < 1600 and old.count('<select ') == 3, (a, b)
selects = ''.join(re.findall(r'<select id="clubFilter\w+".*?</select>', old, re.S))
assert selects.count('</select>') == 3
html = html[:a] + shell('hdgClubsPage', 'clubTable') + f'<div hidden>{selects}</div>' + html[b:]

close = html.rfind('</body>')
assert close > 0 and re.fullmatch(r'</body>\s*</html>\s*', html[close:])
html = (html[:close] + """<style id="v730-style">
#area-overview .ad-report-section-title{scroll-margin-top:96px}
#area-overview .ad-report-list-card.v730-found{animation:v730-found 2.4s ease-out}
@keyframes v730-found{0%,45%{box-shadow:0 0 0 3px #f2b94b}100%{box-shadow:0 0 0 3px transparent}}
""" + (here / 'reports.css').read_text().replace('#reportTable', ':is(#reportTable,#hdgReportDialog)') + (here / 'clubs.css').read_text() + """</style>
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
