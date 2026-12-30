"""Build v765 (Area Directors home: status bar, Area board, needs-action list, chosen club) on top of a v764 build.
Usage: make_v765.py <v764 file> <private output>. Keep output private."""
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
part=lambda name:(here/'v765'/name).read_text().rstrip('\n')+'\n'

# Markup: today's table page becomes an empty screen that the script draws
cut('<section id="area-overview" class="tab" hidden>','</section>',
    '<section id="area-overview" class="tab ds-screen" hidden aria-label="Area Directors">\n      <div class="ad"><div id="adBody"></div></div>\n    ')

# Script: the app's own draw calls go to the new screen
swap("function renderAreaOverview(){ hdgDrawPage('area'); }","function renderAreaOverview(){ window.hdAreaDraw&&window.hdAreaDraw(); }")
swap("if(document.querySelector('#areaOverviewTable .hdg-table'))renderAreaOverview();","if(document.querySelector('#adBody>*'))renderAreaOverview();")

# The download button makes the existing Area Situation Report for whichever Area is chosen
swap("deck=u.role==='area-director'?areaDeck(u):window.__hdgDeck==='training'?trainingDeck(u):divisionDeck(u)",
     "deck=window.__hdgArea?areaDeck({...u,area:window.__hdgArea,name:''}):u.role==='area-director'?areaDeck(u):window.__hdgDeck==='training'?trainingDeck(u):divisionDeck(u)")
swap("const u=activeDashboardUser(),isArea=u.role==='area-director';\n const overlay=el('presentation')",
     "const u=window.__hdgArea?{...activeDashboardUser(),area:window.__hdgArea}:activeDashboardUser(),isArea=!!window.__hdgArea||u.role==='area-director';\n const overlay=el('presentation')")

k=s.rindex('</body>')
s=s[:k]+'<style id="v765">'+part('area.css')+'</style>\n<script id="v765-js">\n'+part('area.js')+'</script>\n'+s[k:]
assert 'Hello Division G! v764' in s
s=s.replace('Hello Division G! v764','Hello Division G! v765').replace('v764-community','v765-community')
out.write_text(s)
print(out,hashlib.sha256(out.read_bytes()).hexdigest())
