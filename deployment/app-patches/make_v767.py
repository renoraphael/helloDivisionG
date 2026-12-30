"""v767: Tools -> Meetings and the meeting details sheet, on a v766 build.

Usage: make_v767.py <v766.html> <out.html>
The roster parser, agenda builder, meeting timer and ballot are not changed.
"""
import re
import sys
from pathlib import Path

source, output = map(Path, sys.argv[1:])
assets = Path(__file__).with_name('v767')
html = source.read_text(encoding='utf-8')


def swap(old, new):
    global html
    assert html.count(old) == 1, f'{html.count(old)}x {old[:90]}'
    html = html.replace(old, new)


def cut(start, end, new):
    """Replace from `start` up to, not including, the next `end`."""
    global html
    assert html.count(start) == 1, f'{html.count(start)}x {start[:90]}'
    i = html.index(start)
    j = html.index(end, i)
    html = html[:i] + new + html[j:]


swap('<title>Hello Division G! v766</title>', '<title>Hello Division G! v767</title>')
if '__HDG_APP_RELEASE__=' in html:
    for suffix in ('.html', ''):
        name, = re.findall(r"""['"]v766-community""" + re.escape(suffix) + """['"]""", html)
        swap(name, name[0] + 'v767-community' + suffix + name[-1])

# Tools -> Meetings. It is the Community page without its tabs, so every meeting tool keeps working where it is.
# (#meetings already means the private meetings under Tasks, hence #club-meetings.)
swap("const asked=id;if(id==='projects'||id==='meetings')id='tasks';",
     "const asked=id;if(id==='projects'||id==='meetings')id='tasks';\n"
     "    const tool767=id==='club-meetings';if(tool767)id='community';")
swap("x.dataset.tab===(id==='visit-reports'?taskTargetForArea():id)",
     "x.dataset.tab===(tool767&&u.role!=='member'?'club-meetings':id==='visit-reports'?taskTargetForArea():id)")
swap("if(id==='visit-reports'){$('pageTitle').textContent='Visit reports';window.hdVisitsRoute?.();}",
     "if(id==='visit-reports'){$('pageTitle').textContent='Visit reports';window.hdVisitsRoute?.();}\n"
     "    if(tool767&&u.role!=='member')$('pageTitle').textContent='Meetings';\n"
     "    window.hdg767Route?.(tool767);")
swap('[data-tab="community"],[data-tab="presentation-tab"]),body.ad-simple',
     '[data-tab="community"],[data-tab="presentation-tab"],[data-tab="club-meetings"]),body.ad-simple')
swap('<a id="leaderIgScheduleNav"',
     '<a id="clubMeetingsNav" class="nav-link hs-item" href="#club-meetings" data-tab="club-meetings" data-nav-label="Meetings">'
     '<svg class="hs-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2"/>'
     '<path d="M8 3v4M16 3v4M4 10h16M8 14h8M8 17h5"/></svg><span>Meetings</span></a>\n      <a id="leaderIgScheduleNav"')
swap("""<button data-community-panel="meetings" onclick="showCommunityPanel('meetings')" type="button">Meetings</button>""", '')
# The phone's More menu picks its icon by tab name.
swap("'presentation-tab':'present',", "'presentation-tab':'present','club-meetings':'agenda',")
# Club posters is under Tools now; showCommunityPanel('poster') still leads there.
swap("""<button data-community-panel="poster" onclick="showCommunityPanel('poster')" type="button">Posters</button>""", '')
swap('<div class="community-panel" id="communityPanelAgenda">',
     '<div class="community-panel" id="communityPanelOverview767"></div>\n'
     '      <div class="community-panel" id="communityPanelAgenda">')
swap('<button class="btn ghost compact" type="button" data-v725-action="change">Change meeting</button>',
     '<button class="btn ghost compact" type="button" data-v767="overview">All meetings</button>\n'
     '            <button class="btn ghost compact" type="button" data-v725-action="change">Change meeting</button>')

# The old calendar pop-up hands every event to the new sheet.
swap('function openEvent(e,day){',
     'function openEvent(e,day){\n'
     ' if(e&&window.hdgMeetingSheet){close();window.hdgMeetingSheet(e,shownMonth.y,shownMonth.m,day);return;}')

# Community (v766): share its helpers, open meetings by club and date, and open the sheet.
swap("const fill=list=>({done:list.filter(x=>x.who).length,all:list.length});",
     "const fill=list=>({done:list.filter(x=>x.who).length,all:list.length});\n"
     "window.hdgCm={monthItems,nextMeeting,rosterFor,slots,fill,signMessage:(...a)=>signMessage(...a),signName:()=>signName(),copyText,toast,saveIcs,"
     "clock24,shortName,isOnline,IANA,clubRow:v=>clubRow(v),drawCalendarCard:()=>drawCalendarCard(),drawSide:()=>drawSide()};")
cut('function openMeeting(no){', 'const eventAt=',
    "function openMeeting(no){\n"
    " const c=clubByNumber(no),m=c&&nextMeeting(c);if(c&&m)window.hdgOpenMeeting?.(c.number,m.source);\n"
    "}\n")
swap("else if(act==='delete')deleteSpecialMeeting(v);",
     "else if(act==='delete'){const ev=[...shown.values()].flat().find(x=>x.specialId===v);"
     "if(ev)window.hdgMeetingSheet?.(ev,0,0,0,true);}")
# The sheet asks in its own red bar, so the browser question is answered for it. Role checks are unchanged.
swap("const before=rows().length;deleteSpecialMeeting(s.id);",
     "const before=rows().length,ask=window.confirm;window.confirm=()=>true;"
     "try{deleteSpecialMeeting(s.id);}finally{window.confirm=ask;}")
swap('data-cm="ics-club" data-v="${H(x.number)}" aria-label="Add the next meeting to my calendar"',
     'data-cm="next-sheet" data-v="${H(x.number)}" aria-label="Open the next meeting"')
cut("else if(act==='ics-club'){", "else if(act==='invite')",
    "else if(act==='next-sheet'){if(state.sheet)closeSheet();window.hdgSheetForClub?.(v);}\n ")
# A listing without a time zone uses the club's own, so calendar files are not an hour off.
swap("window.renderDistrict87Explorer=drawClubs;",
     "window.renderDistrict87Explorer=drawClubs;\n"
     "window.hdgClubZone=x=>{\n"
     " const text=`${x.zone} ${x.schedule}`,named=text.match(/\\b(WIB|WITA|WIT|MYT)\\b/i),utc8=/^[KDS]$/.test(x.division)?'MYT':'WITA';\n"
     " if(named)return named[1].toUpperCase();\n"
     " const gmt=text.match(/(?:GMT|UTC)\\s*\\+\\s*0?(\\d)/i);\n"
     " if(gmt)return gmt[1]==='7'?'WIB':gmt[1]==='9'?'WIT':utc8;\n"
     " if(x.division==='J'||x.division==='M')return 'WIB';\n"
     " if(x.division==='G')return clubTimezoneInfo(x.own||{city:x.hub},{...x.d,timezone:''}).alias;\n"
     " return utc8;\n"
     "};")

css = (assets / 'meetings.css').read_text(encoding='utf-8')
js = (assets / 'meetings.js').read_text(encoding='utf-8')
closing, = re.findall(r'</body>\s*</html>\s*\Z', html)
swap(closing, f'<style id="v767">{css}</style>\n<script id="v767-js">\n{js}</script>\n{closing}')
output.write_text(html, encoding='utf-8')
print('v767 written', output)
