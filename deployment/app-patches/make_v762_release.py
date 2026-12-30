"""Release build of v762 (Contests v760 + TLI v761 + IG calendar v762 by Codex, with Opus polish).
Usage: make_v762_release.py <v759 offline or pre-speed community> <private output>. Keep output private."""
import sys,subprocess,tempfile,hashlib
from pathlib import Path
src,out=map(Path,sys.argv[1:])
here=Path(__file__).resolve().parent
if here.parents[1] in out.resolve().parents: sys.exit('Keep the output outside the repository')
with tempfile.TemporaryDirectory() as d:
    d=Path(d)
    run=lambda *a:subprocess.run([sys.executable,*map(str,a)],check=True,stdout=subprocess.DEVNULL)
    run(here/'make_v761.py',src,d/'tli.html')
    run(here/'make_v760.py','--integration-test',d/'tli.html',d/'combined.html')
    run(here/'make_v762.py',d/'combined.html',d/'v762.html')
    s=(d/'v762.html').read_text()
def swap(a,b):
    global s
    assert s.count(a)==1,(a[:70],s.count(a))
    s=s.replace(a,b)
# Contests: Division G's curated short club names on the board (full name stays in the hover label)
swap("return chip('club',c.name,c.id,","return chip('club',(typeof calendarClubBrand==='function'&&calendarClubBrand(c.number)?.shortName)||c.name,c.id,")
# TLI: date, place, Areas and lead as one row of icon facts, tools beside the status pill
old=""" <div class="line761"><h2>${H(t.name)}</h2>${pill761(t)}</div>
 <div>${H(pretty(t.date)||'Date pending')} · ${H(sessionTime761(t))}</div><div>${place}</div>
 <div class="line761"><div>${H(t.areas||'All areas')} · ${count} clubs ${lead?` · <b title="${H(lead)}">${H(lead.split(/\\s+/).map(x=>x[0]).slice(0,2).join(''))}</b> lead`:''}</div>
 <div class="tools761">"""
new=""" <div class="line761"><h2>${H(t.name)}</h2><div class="tools761">${pill761(t)}"""
swap(old,new)
swap("""${action761('menu','More session actions')}</div></div>
 <div class="menu761" hidden>""","""${action761('menu','More session actions')}</div></div>
 ${facts762(t,online,link,count,lead)}
 <div class="menu761" hidden>""")
swap("function detail761(t,clubs){","""const facts762=(t,online,link,count,lead)=>{
 const P={cal:paths761.cal,pin:'M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12zM12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5',web:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21a8 8 0 0 1 16 0'};
 const f=(k,main,sub)=>`<div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${P[k]}" stroke-width="1.8"/></svg><b>${main}</b><small>${H(sub)}</small></div>`;
 const place=online?(/^https?:\\/\\/[^\\s]+$/i.test(link)?`<a href="${H(link)}" target="_blank" rel="noopener noreferrer">Join online</a>`:'Link pending'):H(tliLocationLabel(t)||'Venue pending');
 return `<div class="facts762">${f('cal',H(pretty(t.date)||'Date pending'),sessionTime761(t))}${f(online?'web':'pin',place,online?'Online':(t.mode||'In-person'))}${f('map',H(!t.areas||/G1.*G2.*G3.*G4/.test(t.areas)?'All areas':'Areas '+t.areas.replace(/,\\s*/g,' + ')),count+' clubs')}${lead?f('user',H(lead),'lead'):''}</div>`;
};
function detail761(t,clubs){""")
s=s.replace(' const place=online?(/^https?:\\/\\/[^\\s]+$/i.test(link)?`<a href="${H(link)}" target="_blank" rel="noopener noreferrer">Join online</a>`:\'Online · link pending\'):H(tliLocationLabel(t)+\' · \'+(t.mode||\'In-person\'));\n','',1)
i=s.rindex('</body>')
s=s[:i]+'<style id="v762-polish">'+(here/'v762-release'/'polish.css').read_text()+'</style>\n'+s[i:]
out.write_text(s)
print(out,hashlib.sha256(out.read_bytes()).hexdigest())
