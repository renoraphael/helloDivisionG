"""Build v729 from a verified v728 file: club goals, members and growth come from the official DCP report everywhere."""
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
    '11b68457fc5dbb8b1bc5b77e59d631fa46197a83a5e54f184d72ac60cbcb7a6e',  # offline
    '4219d4b357035e5438e5444518d6dc7fa2c45d92e1dcc88a420545cfe5cfe290',  # community
    '1713a5b9bb75ba6114dcdc1a3f0f59d7e5160554a35c37ff2e7b98aba4406474',  # member
}:
    parser.error('Expected a verified v728 build')
html = data.decode()

def swap(old, new, count=1):
    global html
    assert html.count(old) == count, (old, html.count(old))
    html = html.replace(old, new)

# 1. Every place that showed or scored the club record's goal field now asks the DCP report first.
# The two import previews keep showing the value in the file being imported.
preview = '<td>${n(c.dcpGoals)}</td></tr>'
swap(preview, '@@preview@@', 2)
swap('n(c.dcpGoals)', 'hdgDcpGoals(c)', 13)
swap('@@preview@@', preview, 2)
swap("""function clubRecognition(c) {
  const members = currentClubMemberCount(c);
  const net = members - n(c.baseMembers);""", """/* v729: goals, members and growth come from the DCP report (the club DCP tile's own model); the club record only where
   the report has nothing for that club. */
function hdgDcpFacts(c) {
  let m = null;
  try { m = window.hdgDcpModel?.(c); } catch (e) {}
  return m && m.date ? m : null;
}
function hdgDcpGoals(c) {
  const goals = hdgDcpFacts(c)?.goals;
  return Number.isInteger(goals) ? goals : n(c.dcpGoals);
}
function clubRecognition(c) {
  const dcp = hdgDcpFacts(c);
  const members = Number.isInteger(dcp?.members) ? dcp.members : currentClubMemberCount(c);
  const net = Number.isInteger(dcp?.growth) ? dcp.growth : members - n(c.baseMembers);""")
# "N more members for Distinguished" counts from the same base as the growth figure.
swap('const memberTarget = Math.min(20, Math.max(n(c.baseMembers)+3, 8));',
     'const memberTarget = Math.min(20, Math.max(rec.members-rec.net+3, 8));')
swap('const memberTarget=Math.min(20, Math.max(n(c.baseMembers)+3, 8));',
     'const memberTarget=Math.min(20, Math.max(rec.members-rec.net+3, 8));')
swap("['DCP goals',num(club.dcpGoals)+'/10','Toastmasters dashboard'],",
     "['DCP goals',hdgDcpGoals(club)+'/10',hdgDcpFacts(club)?'DCP report '+prettyDate(hdgDcpFacts(club).date):'Club record'],")

# 2. The DCP model is shared, and a newer report redraws the app and an open presentation.
swap(" window.hdgDcpTile=tile;\n", """ window.hdgDcpTile=tile;
 window.hdgDcpModel=model;
 function recalculate(){
  try{if(typeof render==='function')render();if(typeof renderCommunityRecognition==='function')renderCommunityRecognition();}
  catch(e){console.warn('DCP report refresh',e);}
  window.dispatchEvent(new Event('hdg-dcp-report'));
 }
""")
swap("""    report=latest;
    try{localStorage.setItem('hdg.public.dcp.v679',JSON.stringify(report));}catch{}
    refreshViews();""", """    const changed=JSON.stringify(latest)!==JSON.stringify(report);
    report=latest;
    try{localStorage.setItem('hdg.public.dcp.v679',JSON.stringify(report));}catch{}
    if(changed)recalculate();
    refreshViews();""")

# 3. Presentation: say where the figures come from, and word an unrecorded award as thresholds met, not as an official award.
swap("""function distinguishedSlide(area){""", """const dcpSource=clubs=>{
 const dates=clubs.map(c=>hdgDcpFacts(c)?.date).filter(Boolean).sort(),missing=clubs.length-dates.length;
 return dates.length?`Goals, members and growth: DCP report ${prettyDate(dates[dates.length-1])}${missing?` (club record for ${missing})`:''}.`:'Goals and members: club records (no DCP report).';
};
function distinguishedSlide(area){""")
swap("${first?`; closest: ${first.c.name}`:''}", "${first&&!done.length?`; closest: ${first.c.name}`:''}")
swap("[['Already Distinguished',done.length,'green']", "[['Distinguished now',done.length,'green']")
swap("`${done.length?plural(done.length,'club')+' Distinguished so far; ':''}",
     "`${done.length?`${plural(done.length,'club')} ${done.length===1?'meets':'meet'} Distinguished now; `:''}")
swap("""<div class="v728-note">${E(CLUB_RULE)}</div>`;""",
     """<div class="v728-note">${E(dcpSource(all.map(x=>x.c)))} ${E(CLUB_RULE)}</div>`;""")
swap("""  `<div class="v728-cclubs${clubs.length>4?' v728-3':''}">""",
     """  `<div class="v728-note">DCP goals: DCP report${clubs.map(c=>hdgDcpFacts(c)?.date).filter(Boolean).sort().slice(-1).map(d=>' '+E(prettyDate(d))).join('')}. Members: current roster.</div><div class="v728-cclubs${clubs.length>4?' v728-3':''}">""")

# 4. Season deadlines in one place, used by the task list, the recognition views and the new Key dates slide.
swap("""function hdgDcpFacts(c) {""", """/* v729: the 2026-27 deadlines the app already used, written once. */
function hdgDeadlines() {
  return {tliEnd:'2027-02-28', renewal:'2027-03-31', paidClubs:'2027-04-30', visitR2:'2027-05-31', yearEnd:'2027-06-30'};
}
function hdgMonthYear(iso) {
  return `${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][Number(iso.slice(5,7))-1]} ${iso.slice(0,4)}`;
}
function hdgDcpFacts(c) {""")
swap("'high','2027-03-31','Membership'", "'high',hdgDeadlines().renewal,'Membership'")
swap("'medium','2027-03-31','Renewal'", "'medium',hdgDeadlines().renewal,'Renewal'")
swap("taskDaysUntil('2027-05-31')<=30?'high':'medium','2027-05-31','AD Visit'",
     "taskDaysUntil(hdgDeadlines().visitR2)<=30?'high':'medium',hdgDeadlines().visitR2,'AD Visit'")
swap("due:'Apr 2027'}", "due:hdgMonthYear(hdgDeadlines().paidClubs)}")
swap("due:'Jun 2027',cap:", "due:hdgMonthYear(hdgDeadlines().yearEnd),cap:")
swap("due:'May 2027'}", "due:hdgMonthYear(hdgDeadlines().visitR2)}")
swap("paid club${paidGap===1?'':'s'} by Apr 2027`", "paid club${paidGap===1?'':'s'} by ${hdgMonthYear(hdgDeadlines().paidClubs)}`")
swap("visit${r2Gap===1?'':'s'} by May 2027`", "visit${r2Gap===1?'':'s'} by ${hdgMonthYear(hdgDeadlines().visitR2)}`")
swap("Distinguished club${distGap===1?'':'s'} by Jun 2027`)", "Distinguished club${distGap===1?'':'s'} by ${hdgMonthYear(hdgDeadlines().yearEnd)}`)")

# 5. The contest results slide (it listed contestants) becomes one timeline of the second half of the year.
start = html.index('function contestSlide(){')
end = html.index('/* ---------- Area Director deck ---------- */', start)
html = html[:start] + (Path(__file__).resolve().parent / 'v729' / 'keydates.js').read_text() + '\n' + html[end:]
swap("tliSlide(''),contestSlide(),", "tliSlide(''),keyDatesSlide(),")

# 6. Online sessions have no venue: say "Online" wherever a venue, location or "TBA" would show.
swap("function tliLocationLabel(t) {\n", "function tliLocationLabel(t) {\n  if(t.mode==='Online' && !t.venue && !t.city) return 'Online';\n")
swap("""const place=[t.venue&&!/^tba$/i.test(t.venue)?t.venue:'',t.city].filter(Boolean).join(', ')||'Venue TBA';
 const when=whenLabel(t);""", """const place=[t.venue&&!/^tba$/i.test(t.venue)?t.venue:'',t.city].filter(Boolean).join(', ')||(t.mode==='Online'?'Online':'Venue TBA');
 const when=whenLabel(t);""")
swap("<strong>${esc(t.venue||'Venue TBA')}</strong><span>${esc([t.city,t.island].filter((v,i,a)=>v&&a.findIndex(x=>normalized(x)===normalized(v))===i).join(' · ')||'Location TBD')}</span>",
     "<strong>${esc(t.venue||(t.mode==='Online'?'Online':'Venue TBA'))}</strong><span>${esc([t.city,t.island].filter((v,i,a)=>v&&a.findIndex(x=>normalized(x)===normalized(v))===i).join(' · ')||(t.mode==='Online'?'No venue needed':'Location TBD'))}</span>")
swap("""<div class="tli-history-primary">${esc(t.venue||'Venue TBA')}</div>""",
     """<div class="tli-history-primary">${esc(t.venue||(t.mode==='Online'?'Online':'Venue TBA'))}</div>""")
swap("location:[t.venue,t.city,t.island].filter(Boolean).join(', '),description:t.notes||'Toastmasters Leadership Institute'",
     "location:[t.venue,t.city,t.island].filter(Boolean).join(', ')||(t.mode==='Online'?'Online':''),description:t.notes||'Toastmasters Leadership Institute'")
swap("meta:[t.venue,t.city,t.island].filter(Boolean).join(' · '),area:t.areas||'Division G'",
     "meta:[t.venue,t.city,t.island].filter(Boolean).join(' · ')||(t.mode==='Online'?'Online':''),area:t.areas||'Division G'")
swap(" else if(sp||e.special){place=e.venue||(sp&&sp.venue)||'';}\n",
     " else if(sp||e.special){place=e.venue||(sp&&sp.venue)||'';}\n if(rec&&!place&&rec.mode==='Online')place='Online';\n")
swap("const missingVenue=!t.venue||/^tba$/i.test(String(t.venue));\n    const missingTime=!t.start;",
     "const missingVenue=t.mode!=='Online'&&(!t.venue||/^tba$/i.test(String(t.venue)));\n    const missingTime=!t.start;")
swap("`${t.city||t.island||'Location'} · ${t.date?prettyDate(t.date):'date TBA'}",
     "`${t.city||t.island||(t.mode==='Online'?'Online':'Location')} · ${t.date?prettyDate(t.date):'date TBA'}")

# 7. Officer training: one card per round instead of one per session.
start = html.index('<div class="v728-sessions">${shown.map(')
end = html.index("return slide('Officer training'", start)
html = html[:start] + '${tliRounds(sessions)}`;\n ' + html[end:]
swap('function tliSlide(area){', (Path(__file__).resolve().parent / 'v729' / 'tli-rounds.js').read_text() + 'function tliSlide(area){')

# 8. A calendar entry may span days (the District conference); it stays off the Bali meeting poster.
swap("""      const displayDate=shiftISODate(s.date,converted.dayShift);
      const d=new Date(`${displayDate}T12:00:00`);
      if(d.getFullYear()===year&&d.getMonth()===month){
        items.push({""", """      for(let day=s.date,i=0;day&&i<7;i++,day=s.endDate&&day<s.endDate?shiftISODate(day,1):''){
      const displayDate=shiftISODate(day,converted.dayShift);
      const d=new Date(`${displayDate}T12:00:00`);
      if(d.getFullYear()===year&&d.getMonth()===month){
        items.push({""")
swap("""          communityEvent:!!s.communityEvent,brand:s.brand||'',region
        });
      }
""", """          communityEvent:!!s.communityEvent,brand:s.brand||'',region
        });
      }
      }
""")
swap("(db.database?.specialMeetings||[]).forEach(x=>{const c=byNumber.get(", "(db.database?.specialMeetings||[]).forEach(x=>{if(x.districtEvent)return;const c=byNumber.get(")

close = html.rfind('</body>')
assert close > 0 and re.fullmatch(r'</body>\s*</html>\s*', html[close:])
html = (html[:close] + """<style id="v729-style">
/* The presentation controls already show the page number on screen; the slide's own number is for PowerPoint. */
#presentation:not(.v728-exporting) #slides .v728-canvas .v728-footer .v728-page{display:none!important}
""" + (Path(__file__).resolve().parent / 'v729' / 'keydates.css').read_text() + """</style>
<script id="v729-dcp-deck">
window.addEventListener('hdg-dcp-report',()=>{
 if(!document.getElementById('presentation')?.classList.contains('active'))return;
 const at=slideIndex;buildSlides();slideIndex=at;showSlide();
});
</script>
<script id="v729-district-tli">
""" + (Path(__file__).resolve().parent / 'v729' / 'district-tli.js').read_text() + '</script>\n'
        + '<script id="v729-district-conference">\n' + (Path(__file__).resolve().parent / 'v729' / 'conference.js').read_text() + '</script>\n' + html[close:])

for name in ('Hello Division G! v728', 'v728-community', 'v728-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v728', 'v729'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
