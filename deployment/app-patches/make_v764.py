"""Build v764 (Overview: Renewals paid ahead as its own card, Division line in Area goals, More box removed)
on top of a v763 build. Usage: make_v764.py <v763 file> <private output>. Keep output private."""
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
part=lambda name:(here/'v764'/name).read_text().rstrip('\n')+'\n'

# Markup: the More box goes; the renewals card sits above Area goals, as in the approved mockup
cut('      <details class="ov-card ov-more" id="ovMore">','      <p class="ov-foot">')
swap('<section class="ov-card" id="ovAreas" aria-label="Area goals"></section>',
     '<section class="ov-card" id="ovRenewals" aria-label="Renewals paid ahead"></section>\n      <section class="ov-card" id="ovAreas" aria-label="Area goals"></section>')

# Script: the card and the Division line replace the More box
cut('function more(){\n const host=$(\'ovMoreBody\')','function controls(){',part('renewals.js')+part('division.js')+'\n')
swap("part('next',()=>next(f));part('more',more);","part('next',()=>next(f));part('renewals',renewalsCard);")
swap("let area='',trendBy='areas',allWatch=false,allPaid=false,query='';","let area='',trendBy='areas',allWatch=false,query='';")
swap("area=d.area;allWatch=allPaid=false;","area=d.area;allWatch=false;")
swap(" if(d.more==='paid'){allPaid=!allPaid;more();return;}\n",
     " if(d.period){paidTo=d.period;renewalsCard();return;}\n if(d.rnwhy!==undefined){renewalWhy=!renewalWhy;renewalsCard();return;}\n")
cut("$('ovMore').addEventListener('toggle'",'\n')
swap('+(out?`<div class="ag-legend" aria-hidden="true">','+(out?divisionLine(rows)+`<div class="ag-legend" aria-hidden="true">')
swap('/* renewal figures (the More row and the situation report) */','/* renewal figures (the situation report) */')

# Area goals badges become outlined like the Renewals ones (one shared rule in overview.css)
swap('#overview .ag-badge{display:grid;place-items:center;width:40px;height:40px;flex:none;border-radius:12px;background:color-mix(in srgb,var(--a) 18%,transparent);color:var(--a);font:700 var(--ds-type-body)/1 var(--ds-font-display)}\n','')

# Style rules that only matched the removed More box
cut('#overview .ov-more>summary{','#overview .ov-foot{')
k=s.rindex('</body>')
s=s[:k]+'<style id="v764">'+part('overview.css')+'</style>\n'+s[k:]
assert 'Hello Division G! v763' in s
s=s.replace('Hello Division G! v763','Hello Division G! v764').replace('v763-community','v764-community')
for gone in ('ovMore','ov-more','allPaid','ov-paid','ov-rec"'):
    assert gone not in s,('left over',gone)
out.write_text(s)
print(out,hashlib.sha256(out.read_bytes()).hexdigest())
