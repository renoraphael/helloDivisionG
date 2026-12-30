"""v773: Meetings tool tabs (Agenda, Table Topics, Slides, Timer & Ballot) and the Community top bar.

Usage: make_v773.py <v772.html> <out.html>
The parser, agenda builder and PDF, Table Topics deck, slides, meeting timer and ballot keep their code.
"""
import re
import sys
from pathlib import Path

source, output = map(Path, sys.argv[1:])
html = source.read_text(encoding='utf-8')
here = Path(__file__).parent / 'v773'


def swap(old, new, count=1):
    global html
    assert html.count(old) == count, f'{html.count(old)}x {old[:90]}'
    html = html.replace(old, new)


swap('<title>Hello Division G! v772</title>', '<title>Hello Division G! v773</title>')
if '__HDG_APP_RELEASE__=' in html:
    for suffix in ('.html', ''):
        name, = re.findall(r"""['"]v772-community""" + re.escape(suffix) + """['"]""", html)
        swap(name, name[0] + 'v773-community' + suffix + name[-1])

# Meetings: what the new top bar needs from the Overview, and the agenda button opens the Agenda tab.
swap('window.hdg767Route=function(tool){',
     "window.hdg767Select=id=>{sel=id;pending=null;};\n"
     "window.hdg767Current=()=>current()?.id||'';\n"
     "window.hdg767Roster=r=>rosterText(r);\n"
     'window.hdg767Route=function(tool){')
swap("else if(act==='agenda')showAgenda();", "else if(act==='agenda')openTool('agenda');")

# The agenda picture: the PDF's own capture, offered to the PNG button.
swap("  window.downloadCommunityAgendaPDFV413=async function(){\n"
     "    const btn=document.getElementById('agendaDownloadPdfBtnV413');",
     "  window.hdgAgendaCaptureV773=async page=>{try{return await svgCaptureV413(page);}catch(_){return await canvasCaptureV413(page);}};\n"
     "  window.downloadCommunityAgendaPDFV413=async function(){\n"
     "    const btn=document.getElementById('agendaDownloadPdfBtnV413');")

# Community: the Area chosen in the top bar narrows the calendar, the map's clubs and Find a club.
start = html.index('/* ---------- what is on screen (memory only, nothing saved) ---------- */')
end = html.index("window.showCommunityPanel=function(panel){\n const result=showPanel.apply", start)
chunk = html[start:end]
calls = chunk.count('calendarScopedClubsForRole()')
assert calls >= 4, f'{calls} club calls in the Community screen'
chunk = chunk.replace('calendarScopedClubsForRole()', 'areaClubs()')
html = html[:start] + (
    "const areaClubs=()=>calendarScopedClubsForRole().filter(c=>!window.hdgCmArea||c.area===window.hdgCmArea);\n"
    "/* Division-wide events (TLI, Division contests) show under every Area */\n"
    "const inArea=e=>{const a=window.hdgCmArea;if(!a)return true;if(e.clubNumber)return clubByNumber(e.clubNumber)?.area===a;\n"
    " return !e.area||!/^G\\d/i.test(String(e.area))||String(e.area)===a;};\n"
) + chunk + html[end:]

swap('try{return communityCalendarEventsForMonth(y,m).map(e=>({...e,iso:isoOf(y,m,e.day)}));}',
     'try{return communityCalendarEventsForMonth(y,m).filter(inArea).map(e=>({...e,iso:isoOf(y,m,e.day)}));}')
swap("&&(!areaKey||`${x.division}:${x.row.area}`===areaKey)",
     "&&(!areaKey||`${x.division}:${x.row.area}`===areaKey)\n"
     "  &&(!window.hdgCmArea||(x.division==='G'&&x.area===window.hdgCmArea))")

# The summary line under the top bar. It needs each TLI's round and each contest's level.
swap("out.push({iso:t.date,name:t.name,kind:'tli',", "out.push({iso:t.date,name:t.name,round:t.round,kind:'tli',")
swap("out.push({iso:c.date,name:c.title||'Contest',kind:'ct',", "out.push({iso:c.date,name:c.title||'Contest',level:c.level||c.type,kind:'ct',")
start = html.index('function summary(dated){')
end = html.index('function drawSide(){', start)
assert end - start < 1600
html = html[:start] + """function summary(dated){
 const today=todayISO(),start=mondayOf(today),week=between(start,addDays(start,6),'Club meeting');
 const specials=week.filter(e=>e.special).length;
 const openRoles=week.filter(e=>{const c=clubByNumber(e.clubNumber);if(!c||e.iso<today)return false;const list=slots(rosterFor(c,{source:e.iso}));return list&&list.some(x=>!x.who);}).length;
 const tli=dated.find(x=>x.kind==='tli'),area=dated.find(x=>x.kind==='ct'&&/\\barea\\b/i.test(`${x.level||''} ${x.name}`)),contest=area||dated.find(x=>x.kind==='ct');
 const day=iso=>H(fmt(iso,{day:'numeric',month:'short'})),round=tli&&/\\d+/.exec(String(tli.round||''));
 return [`<span><b>${week.filter(e=>!e.special).length}</b> club meetings this week</span>`,
  specials?`<span><b>${specials}</b> special ${specials===1?'meeting':'meetings'}</span>`:'',
  tli?`<span><i class="cx-dot is-tli"></i>${round?`TLI Round ${round[0]}`:'Next TLI'} <b>${day(tli.iso)}</b></span>`:'',
  contest?`<span><i class="cx-dot is-ct"></i>${area?'Area contests from':'Next contest'} <b>${day(contest.iso)}</b></span>`:'',
  openRoles?`<span><b>${openRoles}</b> ${openRoles===1?'meeting':'meetings'} with open roles</span>`:''].join('');
}
""" + html[end:]

css = (here / 'meet-tabs.css').read_text(encoding='utf-8') + (here / 'community-top.css').read_text(encoding='utf-8')
js = (here / 'meet-tabs.js').read_text(encoding='utf-8') + (here / 'community-top.js').read_text(encoding='utf-8')
assert '</script' not in js.lower() and '</style' not in css.lower()
closing, = re.findall(r'</body>\s*</html>\s*\Z', html)
swap(closing, f'<style id="v773">\n{css}</style>\n<script id="v773-js">\n{js}</script>\n{closing}')
output.write_text(html, encoding='utf-8')
print('v773 written', output)
