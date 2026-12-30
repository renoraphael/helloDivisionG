"""Build v766 (Community: Calendar, Find a club, Recognition, Leaders) on top of a v765 build.
Usage: make_v766.py <v765 file> <private output>. Keep output private."""
import sys,hashlib
from pathlib import Path
src,out=map(Path,sys.argv[1:])
here=Path(__file__).resolve().parent
if here.parents[1] in out.resolve().parents: sys.exit('Keep the output outside the repository')
s=src.read_text()
def swap(a,b):
    global s
    assert s.count(a)==1,(a[:80],s.count(a))
    s=s.replace(a,b)
def cut(start,end,new=''):
    """Replace from the unique start text up to (not including) the next end text."""
    global s
    assert s.count(start)==1,(start[:80],s.count(start))
    i=s.index(start); j=s.index(end,i)
    s=s[:i]+new+s[j:]
part=lambda name:(here/'v766'/name).read_text().rstrip('\n')+'\n'

# Tabs: Calendar, Find a club, Recognition, Leaders, then Meetings and Posters as they were
tab=lambda key,label,extra='':f'        <button{extra} data-community-panel="{key}" onclick="showCommunityPanel(\'{key}\')" type="button">{label}</button>\n'
cut('<div class="community-tabs no-print">','<div class="community-panel active" id="communityPanelEvents">',
    '<div class="community-tabs no-print">\n'+tab('events','Calendar',' class="active"')+tab('district87','Find a club')
    +tab('recognition','Recognition')+tab('council','Leaders')+tab('meetings','Meetings')
    +tab('poster','Posters')+'      </div>\n\n      ')

# The member sidebar lists the same panels in the same order, with the same names
links={}
for key in ['events','meetings','poster','district87','recognition','council']:
    head=f'<button type="button" class="member-community-link{" active" if key=="events" else ""}" data-member-community-panel="{key}"'
    assert s.count(head)==1,key
    i=s.index(head); j=s.index('</button>',i)+len('</button>')
    links[key]=s[i:j]
first=s.index(links['events']); last=s.index(links['council'])+len(links['council'])
def rename(block,old,new):
    assert block.count(old)==1,(old,block.count(old))
    return block.replace(old,new)
links['events']=rename(links['events'],'>Events & Calendar<','>Calendar<')
links['district87']=rename(links['district87'],'>Explore District 87<','>Find a club<')
links['council']=rename(links['council'],'>Leadership Directory<','>Leaders<')
s=s[:first]+'\n'.join(links[k] for k in ['events','district87','recognition','council','meetings','poster'])+s[last:]

# Markup of the four rebuilt panels. The ids the app already reads are kept.
ZONES='<div class="ds-seg" role="group" aria-label="Time zone"><button type="button" id="calendarTimezoneWIB" data-cm="zone" data-v="WIB">WIB</button><button type="button" id="calendarTimezoneWITA" data-cm="zone" data-v="WITA">WITA</button></div>'
REGIONS=''.join(f'<label><input type="checkbox" value="{v}" checked onchange="onCalendarRegionFilterChange()"><span>{t}</span></label>' for v,t in
    [('east-java','East Java'),('bali','Bali'),('kalimantan','Kalimantan'),('sulawesi','Sulawesi'),('online','Online')])
def options(values): return ''.join(f'<option>{v}</option>' for v in values)
FORM=('<form id="specialMeetingForm" onsubmit="saveSpecialMeeting(event)"><section><h3>Meeting</h3><div class="hds-g2">'
  '<div class="hds-f full"><label for="specialMeetingClub">Club</label><select id="specialMeetingClub" required onchange="updateSpecialMeetingDefaults()"></select></div>'
  '<div class="hds-f full"><label for="specialMeetingTitle">Meeting title</label><input id="specialMeetingTitle" required placeholder="e.g. Special Workshop / Open House"></div>'
  '<div class="hds-f"><label for="specialMeetingDate">Date</label><input id="specialMeetingDate" type="date" required></div>'
  '<div class="hds-f"><label for="specialMeetingTimezone">Time zone</label><select id="specialMeetingTimezone">'+options(['WITA','WIB','WIT'])+'</select></div>'
  '<div class="hds-f"><label for="specialMeetingStart">Start time</label><input id="specialMeetingStart" type="time" required></div>'
  '<div class="hds-f"><label for="specialMeetingEnd">End time</label><input id="specialMeetingEnd" type="time"></div>'
  '<div class="hds-f full"><label for="specialMeetingMode">Format</label><select id="specialMeetingMode">'+options(['In-person','Online only','Hybrid'])+'</select></div>'
  '<div class="hds-f full"><label for="specialMeetingVenue">Venue or link</label><input id="specialMeetingVenue" placeholder="Venue, city or meeting link"></div>'
  '<div class="hds-f full"><label for="specialMeetingNotes">Notes</label><input id="specialMeetingNotes" placeholder="Optional details"></div>'
  '</div></section></form>')

# the form keeps the same format and time zone choices as today's
old_form=s[s.index('<form class="editor-body" id="specialMeetingForm"'):]
old_form=old_form[:old_form.index('</form>')]
import re
for field in ['specialMeetingMode','specialMeetingTimezone']:
    block=re.search(rf'id="{field}"[^>]*>(.*?)</select>',old_form,re.S).group(1)
    FORM=re.sub(rf'(<select id="{field}">).*?(</select>)',lambda m:m.group(1)+block+m.group(2),FORM,flags=re.S)

CALENDAR=f'''<div class="community-panel active" id="communityPanelEvents">
        <div class="ds-screen cm">
          <div class="cm-head">
            <div class="cm-sum" id="cmSum"></div>
            <div class="cm-headtools no-print">
              <div class="ds-seg" id="calendarScopeControl" role="group" aria-label="Calendar scope" hidden><button type="button" id="calendarScopeDefault" onclick="setCommunityCalendarScope('default')">Default</button><button type="button" id="calendarScopeDivision" onclick="setCommunityCalendarScope('division')">Whole Division</button></div>
              <div id="cmViews" class="ds-seg" role="group" aria-label="View"></div>
              {ZONES}
            </div>
          </div>
          <div class="cm-grid">
            <section class="cm-card cm-cal">
              <div class="cm-bar no-print">
                <div class="cm-nav" id="cmNav"><span id="cmPrev"></span><h3 id="communityCalendarTitle"></h3><span id="cmNext"></span><button type="button" class="ds-btn ds-m ds-quiet" data-cm="today"><span>Today</span></button></div>
                <span class="cm-grow"></span>
                <details class="cm-pop"><summary class="ds-btn ds-m ds-quiet ds-ico" aria-label="Choose regions"><span id="cmFilterIcon" class="cm-ic"></span></summary><div class="cm-regions" id="calendarRegionFilter">{REGIONS}</div></details>
                <span id="cmTools" class="cm-tools"></span>
                <div class="cm-typerow" id="cmTypeRow"><div id="cmTypes" class="ds-seg" role="group" aria-label="Event type"></div></div>
              </div>
              <select id="communityEventType" hidden aria-hidden="true"><option value=""></option><option value="TLI"></option><option value="Contest"></option><option value="Club meeting"></option></select>
              <div id="cmBody"></div>
              <div id="communityDivisionMap" class="division-map-view" hidden></div>
              <div class="cm-foot" id="cmFoot"><p class="cm-note" id="cmRecess"></p><p class="cm-legend"><span><i class="is-club"></i>Club colour</span><span><i class="is-sp"></i>Special meeting</span><span><i class="is-tli"></i>TLI</span><span><i class="is-ct"></i>Contest</span></p><p class="cm-small" id="cmZone"></p></div>
            </section>
            <aside class="cm-side no-print" id="cmSide" aria-label="Next meetings"></aside>
          </div>
          <div hidden>{FORM}</div>
        </div>
      </div>

      '''
cut('<div class="community-panel active" id="communityPanelEvents">','<div class="community-panel" id="communityPanelDistrict87">',CALENDAR)

# Find a club keeps today's filter ids, which the search box elsewhere in the app also sets
block=s[s.index('<div class="community-panel" id="communityPanelDistrict87">'):s.index('<section id="v725MeetingBar"')]
def select(ident,label):
    m=re.search(rf'<select class="app-standard-select" id="{ident}"([^>]*)>(.*?)</select>',block,re.S)
    assert m,ident
    return f'<label class="cm-field"><span>{label}</span><select class="cm-sel" id="{ident}"{m.group(1)}>{m.group(2)}</select></label>'
CLUBS=f'''<div class="community-panel" id="communityPanelDistrict87">
        <div class="ds-screen cm">
          <div class="cm-sum" id="cmClubSum"></div>
          <div class="cm-find">
            <details class="cm-card cm-filters no-print" id="cmFilters" open>
              <summary>Filters</summary>
              <div class="cm-fbody">
                <label class="cm-field"><span>Search</span><input class="cm-input" id="d87Search" type="search" placeholder="Club, city or number" oninput="renderDistrict87Explorer()"></label>
                {select('d87Division','Division')}
                {select('d87Area','Area')}
                {select('d87Hub','Nearby')}
                <div class="cm-field"><span>Meets on</span><div class="cm-days" id="cmDays" role="group" aria-label="Meets on"></div></div>
                <div class="cm-field"><span>Time</span><div class="ds-seg" id="cmTime" role="group" aria-label="Time of day"><button type="button" data-cm="time-filter" data-v="morning">Morning</button><button type="button" data-cm="time-filter" data-v="day">Day</button><button type="button" data-cm="time-filter" data-v="evening">Evening</button></div></div>
                {select('d87Mode','How')}
                <div class="cm-actrow"><button type="button" class="ds-btn ds-m ds-quiet" data-cm="find"><span>Toastmasters Find a Club</span></button><span id="cmReset"></span></div>
              </div>
            </details>
            <section class="cm-card cm-results">
              <div class="cm-cardhead"><h3 id="d87ResultCount" role="status"></h3><div class="ds-seg" id="cmSort" role="group" aria-label="Sort"><button type="button" data-cm="sort" data-v="soon">Soonest</button><button type="button" data-cm="sort" data-v="az">A–Z</button></div></div>
              <div id="d87ExplorerResults"></div>
            </section>
            <aside class="cm-card cm-detailcard" id="cmDetail" aria-label="Club details"></aside>
          </div>
        </div>
      </div>

      '''
cut('<div class="community-panel" id="communityPanelDistrict87">','<section id="v725MeetingBar"',CLUBS)

cut('<div class="community-panel" id="communityPanelRecognition">','<div class="community-panel" id="communityPanelCouncil">',
    '<div class="community-panel" id="communityPanelRecognition">\n        <div class="ds-screen cm">\n          <div class="cm-sum" id="cmRecSum"></div>\n          <div class="cm-recs" id="communityRecognitionGrid"></div>\n        </div>\n      </div>\n\n      ')
cut('<div class="community-panel" id="communityPanelCouncil">','</section>',
    '<div class="community-panel" id="communityPanelCouncil">\n        <div class="ds-screen cm" id="communityCouncilDirectory"></div>\n      </div>\n    ')

# The calendar's own event sheet stays; let the new screen open it
swap('function openEvent(e,day){',
     'window.hdgCalEvent=(e,y,m)=>{shownMonth={y,m,byDay:new Map()};openEvent(e,e.day);};\n'
     'window.hdgCalDay=(day,y,m,list)=>{shownMonth={y,m,byDay:new Map([[day,list]])};openDay(day);};\n'
     'function openEvent(e,day){')

# The event sheet (Month, Week, Map) had no Delete for special meetings, unlike the old events list.
# A red bin on the left of the sheet footer; deleteSpecialMeeting asks before it deletes.
NEXT=" const sub=e.special?e.specialTitle:e.extraSeries?e.parentClubName:"
swap(NEXT," const del=window.hdgSpecialDelete&&window.hdgSpecialDelete(e);\n"
     " if(del){acts.del=del;btns.push('<button type=\"button\" class=\"ds-btn ds-m ds-quiet ds-ico cm-del\" data-v682-act=\"del\" aria-label=\"Delete special meeting\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13\"/></svg></button>');}\n"+NEXT)

# One start/end reader for every v766 view. meetingTimeLabel reads "6:30–8:30 PM" as 8:30 PM;
# it is left alone for the agenda, posters and the other screens that call it.
HOURS=r"""/* v766: start and end from the schedule text */
function meetingHours(schedule){
  const s=String(schedule||'');
  const m=s.match(/(\d{1,2}(?:[.:]\d{2})?)\s*(AM|PM)?\s*(?:[–—-]|\bto\b)\s*(\d{1,2}(?:[.:]\d{2})?)\s*(AM|PM)/i);
  if(!m){
    const start=meetingTimeLabel(s),end=meetingEndTimeLabel(s);
    return {start,end:parseClockMinutes(end)>parseClockMinutes(start)?end:''};
  }
  const t=(v,half)=>`${/[.:]/.test(v)?v.replace('.',':'):`${v}:00`} ${half.toUpperCase()}`;
  const end=t(m[3],m[4]);let start=t(m[1],m[2]||m[4]);
  if(!m[2]&&parseClockMinutes(start)>parseClockMinutes(end))start=t(m[1],/pm/i.test(m[4])?'AM':'PM');
  return {start,end};
}

"""
END_FN="function meetingEndTimeLabel(schedule){"
swap(END_FN,HOURS+END_FN)
# the calendar (month, week, list, PPTX)
swap("const sourceTime=meetingTimeLabel(series.schedule);\n        const sourceEnd=meetingEndTimeLabel(series.schedule);",
     "const {start:sourceTime,end:sourceEnd}=meetingHours(series.schedule);")

k=s.rindex('</body>')
s=s[:k]+'<style id="v766">'+part('community.css')+'</style>\n<script id="v766-js">\n'+part('community.js')+'</script>\n'+s[k:]
assert 'Hello Division G! v765' in s
s=s.replace('Hello Division G! v765','Hello Division G! v766').replace('v765-community','v766-community')
out.write_text(s)
print(out,hashlib.sha256(out.read_bytes()).hexdigest())
