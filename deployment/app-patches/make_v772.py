"""v772: the Meetings agenda button lands on the agenda, or on Generate when there is none yet.

Usage: make_v772.py <v771.html> <out.html>
The agenda builder, parser and PDF code are not changed.
"""
import re
import sys
from pathlib import Path

source, output = map(Path, sys.argv[1:])
html = source.read_text(encoding='utf-8')


def swap(old, new):
    global html
    assert html.count(old) == 1, f'{html.count(old)}x {old[:90]}'
    html = html.replace(old, new)


swap('<title>Hello Division G! v771</title>', '<title>Hello Division G! v772</title>')
if '__HDG_APP_RELEASE__=' in html:
    for suffix in ('.html', ''):
        name, = re.findall(r"""['"]v771-community""" + re.escape(suffix) + """['"]""", html)
        swap(name, name[0] + 'v772-community' + suffix + name[-1])

# The card says what the button will do: open the agenda there is, or make one.
swap("ico('eye','Open agenda','agenda'),",
     "made?ico('eye','Open agenda','agenda'):btn('make','Make agenda','agenda','ds-quiet mt-make'),")
swap(''' doc:'<path d="M14 3H6v18h12V7zM14 3v4h4M9 12h6M9 16h6"/>',''',
     ''' make:'<path d="M14 3H6v18h12V7zM14 3v4h4M12 11v6M9 14h6"/>',\n doc:'<path d="M14 3H6v18h12V7zM14 3v4h4M9 12h6M9 16h6"/>',''')
swap("else if(act==='agenda')openTool('agenda');", "else if(act==='agenda')showAgenda();")
# The panel opens at its top and then lays itself out, so bring the target into view once it has settled.
swap("function meetingTool(action){",
     """function showAgenda(){
 const r=current();if(!r)return;
 const made=generatedMeetingsV725.has(r.id);
 if(!openTool('agenda'))return;
 const target=()=>made?$('agendaGeneratedView'):$('agendaGenerateButton');
 let tries=0,last=null;
 const settle=()=>{
  if(activeCommunityPanel!=='agenda')return;
  const el=target();if(!el)return;
  /* stop below the meeting bar, which stays at the top of the screen */
  const bar=$('v725MeetingBar'),off=(bar&&getComputedStyle(bar).position==='sticky'?bar.offsetHeight:0)+8;
  const top=Math.round(el.getBoundingClientRect().top+window.scrollY)-off;
  /* move the page up and down only: scrollIntoView would also drag a wide card sideways */
  if(top!==last){last=top;window.scrollTo({top:top-(made?0:Math.max(0,(window.innerHeight-off-el.offsetHeight)/2)),behavior:'instant'});}
  if(++tries<8)setTimeout(settle,150);
 };
 setTimeout(settle,60);
}
function meetingTool(action){""")
css = (".mt-tool>div{flex-wrap:wrap}\n"
       "html body .mt-wrap .mt-make:not(#_){padding:0 10px!important;gap:6px!important}\n"
       # v770's tab switch rule outranked v767's, so the Community tabs showed again on Tools → Meetings.
       "html body.mt767 #community .community-tabs:not(#_):not(#_):not(#_):not(#_){display:none!important}\n")
closing, = re.findall(r'</body>\s*</html>\s*\Z', html)
swap(closing, f'<style id="agenda772">{css}</style>\n{closing}')
output.write_text(html, encoding='utf-8')
print('v772 written', output)
