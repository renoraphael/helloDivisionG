"""Build v763 (Contests club result sheet, screen only with no new saved fields, TLI goal board in the visit-board look) on top of the v762 release build.
Usage: make_v763.py <v759 offline or pre-speed community> <private output>. Keep output private."""
import sys,subprocess,tempfile,hashlib,re
from pathlib import Path
src,out=map(Path,sys.argv[1:])
here=Path(__file__).resolve().parent
if here.parents[1] in out.resolve().parents: sys.exit('Keep the output outside the repository')
with tempfile.TemporaryDirectory() as d:
    d=Path(d)
    subprocess.run([sys.executable,str(here/'make_v762_release.py'),str(src),str(d/'v762.html')],check=True,stdout=subprocess.DEVNULL)
    s=(d/'v762.html').read_text()
def swap(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:80],s.count(a))
    s=s.replace(a,b)
# Contests: the new club / Area / Division result sheet
i=s.index(' function rank(scope,id,focus){'); j=s.index('\n function assign(',i)
s=s[:i]+(here/'v763'/'rank.js').read_text().rstrip('\n')+'\n'+s[j:]
swap("x:'M6 6l12 12M6 18 18 6'\n };","x:'M6 6l12 12M6 18 18 6',\n  trophy:'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4',\n  info:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 11v5M12 8h.01',\n  up:'M12 19V5M6 11l6-6 6 6'\n };")
# TLI goal board: labelled club tiles instead of wide unlabelled bars; badges outlined (v762 solid fill removed)
swap("""return `<button class="seat761 ${n>=4?'ok':n?'some':'none'}" data-do="club" data-val="${H(c.number)}" title="${label}" aria-label="${label}"></button>`;""",
"""return `<button class="seat761 tile763 ${n>=4?'ok':n?'some':'none'}" data-do="club" data-val="${H(c.number)}" title="${label}" aria-label="${label}">${n>=4?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5L20 7" stroke-width="2"/></svg>':''}<span>${H((typeof calendarClubBrand==='function'&&calendarClubBrand(c.number)?.shortName)||c.name)}</span>${n>=4?'':`<em>${n}/4</em>`}</button>`;""")
swap("#tr761 .area761 strong,#phone761 .area761 strong{background:var(--area);color:#0d1b2e;font-weight:700}\n","")
# TLI sessions: show both rounds in the list (chosen round first), and both rounds' trained counts in the summary
swap("const match=all.filter(t=>(!round761of(t)||round761of(t)===tr.round)&&norm(","const match=all.filter(t=>norm(")
swap("const upcoming=rows.filter(t=>!past(t)&&round761of(t)),done=rows.filter(t=>past(t)&&round761of(t)).reverse(),misc=rows.filter(t=>!round761of(t));","const upcoming=rows.filter(t=>!past(t)&&round761of(t)===tr.round),done=rows.filter(t=>past(t)&&round761of(t)===tr.round).reverse(),otherR=rows.filter(t=>round761of(t)===3-tr.round).reverse(),misc=rows.filter(t=>!round761of(t));")
swap("||upcoming[0]||done[0]||misc[0];","||upcoming[0]||done[0]||otherR[0]||misc[0];")
swap("+group('Done',done,true)+group('Other sessions',misc)","+group('Round '+tr.round+' · Done',done,true)+group('Round '+(3-tr.round)+' · '+(3-tr.round<current761()?'Done':'Next'),otherR)+group('Other sessions',misc)")
swap("const other=all.filter(t=>round761of(t)===3-tr.round&&t.status!=='Cancelled').reduce((a,t)=>a+num(t.officers),0);","const trained763=k=>all.filter(t=>round761of(t)===k&&t.status!=='Cancelled').reduce((a,t)=>a+num(t.officers),0);")
swap("<span><b>${other}</b> officer attendances in Round ${3-tr.round}</span>","<span>Officers trained · Round 1 <b>${trained763(1)}</b> · Round 2 <b>${trained763(2)}</b></span>")
k=s.rindex('</body>')
s=s[:k]+'<style id="v763">'+(here/'v763'/'v763.css').read_text()+'</style>\n'+s[k:]
s=s.replace('Hello Division G! v762','Hello Division G! v763').replace('v762-community','v763-community')
out.write_text(s)
print(out,hashlib.sha256(out.read_bytes()).hexdigest())
