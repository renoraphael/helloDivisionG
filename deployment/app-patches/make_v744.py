"""Build v744 from a verified v743 file: Situation report slides 3-5 are content-sized and centred (roomier cards and rows, 14px pills), and slide 5 (Membership and renewal) is rewritten in plain words from the same data. Earlier v743 notes: the Situation report's six KPI cards are laid out top-down with even padding, centred, and each has an icon beside its label (the "Renewed until Mar 2027" label is one uppercase label); the area progress table shows one elongated pill per club instead of a thin bar. Run once per build (offline, community; the member build joins when a v742 member build exists)."""
import re
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

parser = ArgumentParser(description=__doc__)
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
here = Path(__file__).resolve().parent
data = args.source.read_bytes()
if args.source.resolve() == args.output.resolve() or args.output.resolve().is_relative_to(root / 'docs'):
    parser.error('Use a separate private output path')
KNOWN = ('7f8eb4e673ab', 'b2a4db1f03d9')  # offline, community (released v743); add the member hash once a v743 member build exists
if not sha256(data).hexdigest().startswith(KNOWN):
    parser.error('Expected a verified v743 build')
html = data.decode()

def swap(old, new):
    global html
    assert html.count(old) == 1, (html.count(old), old[:100])
    html = html.replace(old, new)

# 0. Round 2 visits open on 1 Feb (Toastmasters window: Round 1 Aug-Nov, Round 2 Feb-May); the app only held the deadlines
swap("visitR2:'2027-05-31', yearEnd:'2027-06-30'}", "visitR2:'2027-05-31', visitR2Start:'2027-02-01', yearEnd:'2027-06-30'}")

# 1. Deck helpers: hd(main, sub) is the one headline shape (short statement + optional subtitle line); slide() takes it or a plain string
swap("const slide=(kicker,headline,body,sub='')=>({kind:'page',html:", r"""const hd=(main,sub='')=>({main,sub});
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const mn=k=>MONTHS[((k%12)+12)%12];
const terms=()=>{const rm=+hdgDeadlines().renewal.slice(5,7),t1=`${mn(rm-6)}–${mn(rm-1)}`,t2=`${mn(rm)}–${mn(rm+5)}`;return {rm,t1,t2,s3:t=>t.split('–').map(x=>x.slice(0,3)).join('–')};};
const r2=()=>{const d=hdgDeadlines(),t=today();return {state:t<d.visitR2Start?'before':t>d.visitR2?'after':'open',month:mn(+d.visitR2Start.slice(5,7)-1)};};
const r2Cell=(opens)=>`<div class="v728-dim v744-none">Opens ${opens.slice(0,3)}</div>`;
const iconImg=(icon,tone)=>{const col={green:'#4fcc97',red:'#f06b78',teal:'#67b9d7',gold:'#f2b94b'}[tone]||'#76afff';const svg=iconSVG(icon).replace('class="icon-svg"','xmlns="http://www.w3.org/2000/svg" width="48" height="48"').replace('stroke="currentColor"',`stroke="${col}"`).replace('stroke-width="1.9"','stroke-width="1.8"').replace(/fill="currentColor"/g,`fill="${col}"`);return `<img class="v743-ic v744-ic" data-svg="1" alt="" aria-hidden="true" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}">`;};
const slide=(kicker,headline,body,sub='')=>{if(headline&&typeof headline==='object'){sub=headline.sub||sub;headline=headline.main;}return {kind:'page',html:""")
swap("<div class=\"v728-body\">${body}</div>`});", "<div class=\"v728-body${sub?' v744-hs':''}\">${body}</div>`};};")

# 2. Pills can show missed clubs in red (after a deadline only)
swap("const pills=(a,b,tone)=>", "const pills=(a,b,tone,miss)=>")
swap("i<a?'t-'+(tone||toneMar(P(a,b))):'off'}", "i<a?'t-'+(tone||toneMar(P(a,b))):miss?'t-red':'off'}")

# 3. Headlines: one short statement, the second idea on its own subtitle line (Situation, Area and Training decks)
swap("return slide(area?`Area ${area} at a glance`:'Division G at a glance',`${good} of ${clubs.length} clubs are in good standing; ${risk?plural(risk,'club')+' at suspension risk':'none at suspension risk'}`,body);",
     "return slide(area?`Area ${area} at a glance`:'Division G at a glance',hd(`${good} of ${clubs.length} clubs are in good standing`,risk?`${plural(risk,'club')} at suspension risk`:'None at suspension risk'),body);")
swap("`${best.a.code} leads renewals at ${best.s.renewal}%; ${worst.a.code} has the most ground to make up at ${worst.s.renewal}%`;\n out.push(slide('Area readiness',areaHead",
     "hd(`${best.a.code} leads renewals at ${best.s.renewal}%`,`${worst.a.code} has the most ground to make up at ${worst.s.renewal}%`);\n out.push(slide('Area readiness',areaHead")
for old in ("rows.length?`${plural(rows.length,'club')} ${rows.length===1?'needs':'need'} attention${gap?`; ${plural(gap,'member')} would close the recovery gap`:''}`:'No club needs urgent attention'",):
    swap(old, "rows.length?hd(`${plural(rows.length,'club')} ${rows.length===1?'needs':'need'} attention`,gap?`${gap} more member${gap===1?'':'s'} would close the recovery gap`:''):'No club needs urgent attention'")
swap("closest?`${closest.entity.replace(/^Area /,'')} is closest to Distinguished, ${recognitionCurrentReadiness(closest,'d')}% ready`:",
     "closest?hd(`${closest.entity.replace(/^Area /,'')} is closest to Distinguished`,`${recognitionCurrentReadiness(closest,'d')}% ready`):")
a = html.index(" const head=`${done.length?`${plural(done.length,'club')}")
b = html.index("\n", a)
html = html[:a] + " const head=done.length?hd(`${plural(done.length,'club')} ${done.length===1?'meets':'meet'} Distinguished now`,`${reach.length} more can still make it`):hd(`${reach.length} of ${all.length} clubs can still make it`,first?`Closest: ${first.c.name}`:'');" + html[b:]
swap("slide(`Area ${code} clubs`,`${s.goodStanding} of ${clubs.length} clubs in good standing; ${s.members} members against a July base of ${s.base}`,",
     "slide(`Area ${code} clubs`,hd(`${s.goodStanding} of ${clubs.length} clubs in good standing`,`${s.members} members now, against ${s.base} in July`),")
swap("slide('Membership and renewal',`${s.secured} of ${s.base} July members are renewed to March 2027 (${s.renewal}%)`,",
     "slide('Membership and renewal',hd(`${s.renewal}% of members have renewed for the ${terms().t1} term`,`${s.secured} of the ${s.base} members we had in July`),")
swap("'<div class=\"v728-note\">Early figures: most Sep 2027 renewals come nearer April, so low numbers now are normal.</div>'",
     "`<div class=\"v728-note\">${terms().t2} renewals usually come in during ${mn(terms().rm-1)} and ${mn(terms().rm)}, so low numbers now are expected. Percentages compare with July membership.</div>`")

# 4. Slide 4 (Visits): date-aware Round 2; Area deck's table follows the same rule
swap("slide('Visits and Club Success Plans',`Round 1 visits are in for ${done(1)} of ${clubs.length} clubs, Round 2 for ${done(2)}`,",
     "slide('Visits and Club Success Plans',hd(done(1)===clubs.length?`All ${clubs.length} clubs visited in Round 1`:`${done(1)} of ${clubs.length} clubs visited in Round 1`,r2().state==='before'?`Round 2 visits open in ${r2().month}`:r2().state==='open'?`Round 2: ${done(2)} of ${clubs.length} so far`:`Round 2: ${done(2)} of ${clubs.length} visited, ${clubs.length-done(2)} missed`),")
swap("pills(l.filter(c=>clubVisitCompleted(c,2)).length,l.length,'accent')", "(r2().state==='before'?r2Cell(r2().month):pills(l.filter(c=>clubVisitCompleted(c,2)).length,l.length,'accent',r2().state==='after'))")
swap("'Visits · Round 2'", "'Visits · Round 2'") if False else None
swap("slide('Readiness and actions',att.length?`${plural(att.length,'club')} ${att.length===1?'needs':'need'} follow-up; Round 1 visits ${r1}/${clubs.length}, Round 2 ${r2}/${clubs.length}`:`No urgent club issues; Round 1 visits ${r1}/${clubs.length}, Round 2 ${r2}/${clubs.length}`,",
     "slide('Readiness and actions',hd(att.length?`${plural(att.length,'club')} ${att.length===1?'needs':'need'} follow-up`:'No urgent club issues',`Round 1 visits ${r1} of ${clubs.length}; ${r2().state==='before'?`Round 2 opens in ${r2().month}`:`Round 2 ${r2c} of ${clubs.length}${r2().state==='open'?' so far':''}`}`),")
swap("const att=attentionRows(code),r1=clubs.filter(c=>clubVisitCompleted(c,1)).length,r2=clubs.filter(c=>clubVisitCompleted(c,2)).length;",
     "const att=attentionRows(code),r1=clubs.filter(c=>clubVisitCompleted(c,1)).length,r2c=clubs.filter(c=>clubVisitCompleted(c,2)).length;")
swap("yes(clubVisitCompleted(c,2),'Done','Pending')", "(r2().state==='before'?r2Cell(r2().month):yes(clubVisitCompleted(c,2),'Done','Pending'))")

# 5. Slide 3 member block: plain words and a people icon; no "1 Jul base" shorthand
swap("<div class=\"v728-rule\"></div><div class=\"v728-label\">Members now · 1 Jul base</div><div class=\"v728-mid\">${s.members} · ${s.base} <span class=\"t-${d<0?'red':d>0?'green':'grey'}-text\">${signed(d)}</span></div></div>`;",
     "<div class=\"v728-rule\"></div><div class=\"v744-lab\">${iconImg('members','teal')}<div class=\"v728-label\">Members</div></div><div class=\"v744-mem\"><span class=\"v744-big\">${s.members}</span><span class=\"v728-dim\">${s.base} in July</span></div><div class=\"v744-chip t-${d<0?'red':d>0?'green':'grey'}\">${d===0?'Same as July':`${Math.abs(d)} ${d<0?'fewer':'more'} than in July`}</div></div>`;")

# 6. Slide 4 note, slide 5 (Membership and renewal): marker classes and plain words, generated from the same data
swap("'v728-tall')\n  +`<div class=\"v728-note\">Detailed Round 1 reports", "'v728-tall v744-fit')\n  +`<div class=\"v728-note v744-note\">Detailed Round 1 reports")
a = html.index("out.push(slide('Membership and renewal',`${mar} of ${ren.base} July members")
b = html.index("Compared with 1 July members.</div>'));", a) + len("Compared with 1 July members.</div>'));")
new = r"""const {rm,t1,t2,s3}=terms(),dirOf=code=>((db.areas||[]).find(x=>x.code===code)||{}).director||'';
 out.push(slide('Membership and renewal',hd(`${P(mar,ren.base)}% of members have renewed for the ${t1} term`,`${mar} of the ${ren.base} members we had in July`),
  `<div class="v728-tiles v728-3 v744-ren">${tile({label:`Clubs that paid ${mn(rm-6)} dues`,value:`${ren.paid} of ${ren.total}`,sub:'clubs',tone:'green'})}${tile({label:`Already renewed for ${t2}`,value:`${ren.sep}`,sub:`members · ${P(ren.sep,ren.base)}% of July membership`,tone:'accent'})}${tile({label:'Clubs with 8+ early renewals',value:`${ren.ready} of ${ren.total}`,sub:`already safe for the ${mn(rm)} term`,tone:'teal'})}</div>`
  +table('1.1fr 2fr 2fr 230px',['Area',`Renewed · ${s3(t1)}`,`Renewed early · ${s3(t2)}`,'Clubs with 8+ early'],ren.areas.map(a=>[name(a.code,dirOf(a.code)),ratio(a.mar,a.base),a.sep?ratio(a.sep,a.base,'grey'):'<div class="v728-dim v744-none">None yet</div>',pills(a.ready,a.n,'green')]),'v728-tall v744-fit v744-s5')
  +`<div class="v728-note v744-note">${t2} renewals usually come in during ${mn(rm-1)} and ${mn(rm)}, so low numbers now are expected. Percentages compare with July membership.</div>`));"""
html = html[:a] + new + html[b:]

# 7. App-wide plain wording for the short "1 Jul base" strings
for old, new in (("of 1 Jul base", "of July membership"), ("vs 1 Jul base", "vs July"), ("<p>1 July base compared with", "<p>July membership compared with")):
    n_ = html.count(old); assert n_ >= 1, old; html = html.replace(old, new); print('replaced', old, n_)

close = html.rfind('</body>')
assert close > 0 and re.fullmatch(r'</body>\s*</html>\s*', html[close:])
html = html[:close] + '<style id="v744-situation-style">\n' + (here / 'v744' / 'situation.css').read_text() + '</style>\n' + html[close:]

for name in ('Hello Division G! v743', 'v743-community', 'v743-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v743', 'v744'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
