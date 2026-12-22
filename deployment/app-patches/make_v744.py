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
KNOWN = ('7f8eb4e673ab', 'b2a4db1f03d9', '76d4eeda2453')  # offline, community (released v743), member (v743, rebuilt from the recovered v741 member)
if not sha256(data).hexdigest().startswith(KNOWN):
    parser.error('Expected a verified v743 build')
html = data.decode()
MEMBER = sha256(data).hexdigest().startswith(KNOWN[2])  # the member build ships no leader seed data (prospects, contests): those swaps are skipped and listed
SKIPPED = []

def swap(old, new):
    global html
    if MEMBER and html.count(old) == 0:
        SKIPPED.append(old[:90]); print('SKIPPED (not in member build):', old[:90]); return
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

# 8. Slide 6 (Needs attention): one action list instead of three tall cards
swap("gap?`${gap} more member${gap===1?'':'s'} would close the recovery gap`:''):'No club needs urgent attention'", "gap?`${gap} more member${gap===1?'':'s'} would bring them all to ${__v728Attention().d.min}`:''):'No club needs urgent attention'")
a = html.index("out.push(slide('Needs attention'")
b = html.index("right now.')));", a) + len("right now.')));")
new = r"""const NA=__v728Attention(),dirFirst=code=>String(((db.areas||[]).find(x=>x.code===code)||{}).director||'').split(/\s+/)[0],
  rdl=(v=>`${+v.slice(8)} ${mn(+v.slice(5,7)-1).slice(0,3)}`)(hdgDeadlines().renewal),needN=x=>Math.max(0,NA.d.min-NA.d.members(x.c)),
  kindRank={risk:0,recovery:1,renewal:2},tagOf={risk:['Suspension risk','red'],recovery:[`Below ${NA.d.min} members`,'gold'],renewal:['Slow renewals','accent']},
  sortedNA=[...NA.items].sort((x,y)=>kindRank[x.p.kind]-kindRank[y.p.kind]||(x.p.kind==='recovery'?needN(y)-needN(x):x.p.kind==='renewal'?x.p.renewal.rate-y.p.renewal.rate:y.p.priority-x.p.priority)),
  fixOf=x=>x.p.kind==='risk'?(/^0 paid/i.test(NA.fact(x))?`No paid members yet: renew by ${rdl}`:NA.fact(x)):x.p.kind==='recovery'?`${NA.d.members(x.c)} member${NA.d.members(x.c)===1?'':'s'} now, ${needN(x)} more needed`:`${x.p.renewal.rate}% of July members renewed`;
 out.push(slide('Needs attention',rows.length?hd(`${plural(rows.length,'club')} ${rows.length===1?'needs':'need'} attention`,gap?`${gap} more member${gap===1?'':'s'} would bring them all to ${NA.d.min}`:''):'No club needs urgent attention',
  rows.length?table('2.1fr 1.1fr 1.5fr 3fr',['Club','Area','Issue','What fixes it'],[...sortedNA.slice(0,9).map(x=>[`<div class="v728-strong">${E(x.c.name)}</div>`,`<div class="v728-strong">${E(x.c.area||'')}</div><div class="v728-dim">${E(dirFirst(x.c.area))}</div>`,`<span class="v744-tag t-${tagOf[x.p.kind][1]}">${E(tagOf[x.p.kind][0])}</span>`,`<div class="v744-fix">${E(fixOf(x))}</div>`]),...(sortedNA.length>9?[[`<div class="v728-dim">+ ${sortedNA.length-9} more in the app (Needs attention)</div>`,'','','']]:[])],'v728-tall v744-fit v744-att'):empty('All clear','No suspension risk, recovery or weak renewal position right now.')));"""
html = html[:a] + new + html[b:]

# 9. Slide 7 (Recognition progress): two real requirement columns with a pill per club, and plain "still needed" words
swap("function recognitionTable(rows){", r"""function recogNote744(rows){
 const mon=mn(+hdgDeadlines().paidClubs.slice(5,7)-1),nm={d:'Distinguished',s:'Select',p:'President’s'},tiers=['d','s','p'];
 const locked=r=>tiers.filter(k=>recognitionRosterLimit(r,k)),sets=rows.map(r=>locked(r).join(''));
 let out='';
 if(sets.some(Boolean)){
  if(sets.every(x=>x===sets[0])){const l=locked(rows[0]).map(k=>nm[k]);out=`${l.length>1?l.slice(0,-1).join(', ')+' and '+l[l.length-1]:l[0]} Distinguished ${l.length>1?'are':'is'} out of reach this year. `.replace('Select, ','Select ').replace(/President’s Distinguished Distinguished/,'President’s Distinguished');}
  else{const g={};rows.forEach(r=>{const ok=tiers.filter(k=>!recognitionRosterLimit(r,k)),top=ok.length?nm[ok[ok.length-1]]:'none';(g[top]=g[top]||[]).push(r.isDivision?'Division G':r.entity.replace(/^Area /,''));});out=Object.keys(g).map(k=>`Up to ${k}: ${g[k].join(', ')}.`).join(' ')+' ';}
 }
 return `${out}Distinguished results come in from ${mon}, so 0 is expected for now.`;
}
function recogTable744(rows){
 const dirFirst=code=>String(((db.areas||[]).find(x=>x.code===code)||{}).director||'').split(/\s+/)[0];
 const dots=(have,base,tone)=>`<div class="v743-pills v744-mini${base>8?' dense':''}" style="--n:${Math.max(1,base)}">${Array.from({length:base},(_,i)=>`<i class="v743-pill ${i<have?'t-'+tone:'off'}"></i>`).join('')}</div>`;
 const out=rows.map(row=>{
  const key=recognitionNextTier(row),ready=recognitionCurrentReadiness(row,key),t=recognitionTarget(row,key),d=row.data,met=recognitionTierMet(d,key,row.isDivision),blocked=!!recognitionRosterLimit(row,key);
  const reqs=[[d.paid,t.paidTarget,'paid club','accent'],[d.dist,t.distTarget,'Distinguished club','gold']];
  const cell=([have,need,,tone])=>`<div class="v744-req${have>=need?' ok':''}"><div class="v728-num"><span class="v728-strong">${have>=need?'✓ ':''}${have}/${need}</span></div>${dots(have,d.base,have>=need?'green':tone)}</div>`;
  const left=reqs.filter(r=>r[0]<r[1]).map(r=>`<span class="v744-need n-${r[3]}">+${r[1]-r[0]} ${r[2]}${r[1]-r[0]===1?'':'s'}</span>`);
  const code=row.entity.replace(/^Area /,'');
  return [`<div class="v728-strong">${E(code)}</div><div class="v728-dim">${row.isDivision?`${d.base} clubs`:E(dirFirst(code))}</div>`,
   `<div class="v728-strong">${E(TIER[key])}</div><div class="v728-dim">${met?'Target met':blocked?'Out of reach':plural(reqs.filter(r=>r[0]<r[1]).length,'requirement')+' left'}</div>`,
   `<div class="v728-ratio"><div class="v728-num"><span class="v728-strong">${ready}%</span> <span class="v728-dim">ready</span></div>${bar(ready,blocked?'grey':met?'green':'accent')}</div>`,
   cell(reqs[0]),cell(reqs[1]),left.length?`<div class="v744-needs">${left.join('')}</div>`:'<div class="v728-strong t-green-text">All met ✓</div>'];
 });
 const head=['Unit','Next target','Readiness','Paid clubs','Distinguished clubs','Still needed'];
 return `<div class="v728-table v728-recog v744-fit v744-rec" style="--cols:.9fr 1.1fr .9fr 1.5fr 1.5fr 1.7fr"><div class="v728-tr v728-th">${head.map(h=>`<div>${h}</div>`).join('')}</div>${out.map(r=>`<div class="v728-tr">${r.map(c=>`<div>${c}</div>`).join('')}</div>`).join('')}</div>`;
}
function recognitionTable(rows){""")
swap("recognitionTable(recog)+`<div class=\"v728-note\">Clubs with an official award so far", "recogTable744(recog)+`<div class=\"v728-note v744-note\">${recogNote744(recog)} Clubs with an official award so far")

# 10. Officer training slide: every in-person TLI 1 and TLI 2 session counts (including supplementary ones hosted elsewhere); only online sessions are hidden
swap("function tliRounds(sessions){\n sessions=sessions.filter(t=>!(t.mode==='Online'&&!t.city));", r"""const tliIsOnline=t=>t.mode==='Online';
const tliRoundFor=t=>{const r=tliRoundOf(t);if(r||t.type!=='Supplementary TLI'||!t.date)return r;const m=+String(t.date).slice(5,7);return m>=6&&m<=10?'tli1':m>=11||m<=2?'tli2':'';};
window.__hdgTliSessions=()=>(db.tlis||[]).map(t=>{const online=tliIsOnline(t),round=tliRoundFor(t);return {round:round||'none',city:t.city||'',date:t.date||'',online,rawRound:t.round||'',type:t.type||'',shown:!online&&!!round,reason:online?'Online session: not listed':!round?'No TLI 1 or TLI 2 round could be worked out: listed under Other sessions (hidden)':'Listed'};});
function tliRounds(sessions){
 sessions=sessions.filter(t=>!tliIsOnline(t));""")
swap("const mine=sessions.filter(t=>tliRoundOf(t)===round);", "const mine=sessions.filter(t=>tliRoundFor(t)===round);")

# 11. Shared line-icon helper (pictures, so the PowerPoint export carries them)
swap("const iconImg=(icon,tone)=>", r"""const lineIcon=(inner,col,cls='v744-li')=>`<img class="${cls}" data-svg="1" alt="" aria-hidden="true" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="${col}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`)}">`;
const LIP=k=>({pin:'<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',people:ICON.people,monitor:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/>',person:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',calendar:ICON.calendar,arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',cap:'<path d="M2 9l10-5 10 5-10 5-10-5z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"/>',trophy:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',check:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4M9 15l2 2 4-4"/>',flag:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>'})[k];
const iconImg=(icon,tone)=>""")

# 12. Slide 10 (Potential new clubs): stage stepper, icon rows, key figure and next step, all from the prospects data
a = html.index("out.push(slide('Potential new clubs'")
b = html.index("appear here.')));", a) + len("appear here.')));")
new = r"""const STAGES=['Lead','Contacted','Planning','Meeting planned','Demo meeting','Building membership','Charter preparation'],
  STAGE_COL={Lead:'#9db4dc',Contacted:'#76afff',Planning:'#f2b94b','Meeting planned':'#c9a7ff','Demo meeting':'#67d4e0','Building membership':'#4fcc97','Charter preparation':'#ff9f6b'},CHARTER_MIN=20;
 const leadCard=p=>{
  const stage=STAGES.includes(p.stage)?p.stage:'Lead',idx=STAGES.indexOf(stage),col=STAGE_COL[stage],pos=idx/(STAGES.length-1),mode=String(p.mode||''),online=/^online$/i.test(mode),person=/in.?person/i.test(mode);
  const place=[p.city,p.island].filter(Boolean).join(' · '),fmt=online?['Online','monitor',col]:person?['In person','people',col]:['Format to be decided','help','#9db4dc'];
  const notes=String(p.notes||'').split(';').map(v=>v.trim()).filter(Boolean),nextRaw=(notes.length>1?notes[notes.length-1]:notes[0]||'').replace(/\.$/,''),next=nextRaw?nextRaw.charAt(0).toUpperCase()+nextRaw.slice(1):'';
  const dt=p.date&&/^\d{4}-\d\d-\d\d$/.test(p.date)?p.date:'';
  const stat=(+p.members>0)?`<div class="v744-stat"><div class="v744-big" style="color:${col}">${+p.members}</div><div class="v744-statt"><div class="v728-strong">${STAGES.indexOf(stage)>=STAGES.indexOf('Charter preparation')?'members':'interested'}</div><div class="v728-bar"><div class="v728-fill" style="width:${Math.min(100,P(+p.members,CHARTER_MIN))}%;background:${col}"></div></div><div class="v728-dim">${+p.members} of ${CHARTER_MIN} to charter</div></div></div>`
   :dt?`<div class="v744-stat"><div class="v744-cal" style="--c:${col}"><div class="v744-cm">${mn(+dt.slice(5,7)-1).slice(0,3).toUpperCase()}</div><div class="v744-cd">${+dt.slice(8)}</div></div><div class="v744-statt"><div class="v728-strong">${stage==='Meeting planned'?'First meeting':stage==='Demo meeting'?'Demo meeting':'Date'}</div><div class="v728-dim">${E(prettyDate(dt))}</div></div></div>`:'';
  return `<div class="v728-lead v744-lead" style="--sc:${col}"><div class="v744-track" style="--p:${pos}"><div class="v744-steps">${STAGES.map((st,i)=>`<i class="v744-st ${i<idx?'done':i===idx?'now':'todo'}"></i>`).join('')}</div><div class="v744-stl">${E(stage)}</div></div>
   ${moveOf(p)?`<div class="v728-takeover">Takeover · ${E(moveOf(p).club.name)} (${E(moveOf(p).club.area||'')})</div>`:''}<div class="v728-mid v744-nm">${E(p.name)}</div>
   <div class="v744-mid"><div class="v744-rows">${online||!place?'':`<div class="v744-ir">${lineIcon(LIP('pin'),col)}<span>${E(place)}</span></div>`}<div class="v744-ir"><span class="v744-fmt${person||online?'':' mute'}">${lineIcon(LIP(fmt[1]),fmt[2])}${E(fmt[0])}</span></div><div class="v744-ir">${lineIcon(LIP('person'),col)}<span>Lead: ${E(p.lead||'to be named')}</span></div></div>${stat}</div>
   ${next?`<div class="v744-next">${lineIcon(LIP('arrow'),col)}<span>${E(next)}</span></div>`:''}</div>`;};
 out.push(slide('Potential new clubs',leads.length?`${plural(fresh.length,'possible new club')}${moves.length?` and ${plural(moves.length,'planned takeover')}`:''}`:'No new club leads recorded yet',
  leads.length?`<div class="v728-leads v744-leads${leads.length>4?' v728-3':''}">${leads.slice(0,6).map(leadCard).join('')}</div>${leads.length>6?`<div class="v728-note">+ ${leads.length-6} more in Community.</div>`:''}`:empty('Nothing in the pipeline yet','Leads added to the growth pipeline appear here.')));"""
html = html[:a] + new + html[b:]

# 13. Slide 11 (Key dates): short titles (the extra goes to the detail line), a line icon by type, the TLI window as its own deadline, and "Club contests begin"
swap("swap_placeholder","swap_placeholder") if False else None
swap("function keyDatesSlide(){", r"""function keyIcon(x){
 const col={contest:'#f2b94b',conference:'#c9a7ff',deadline:'#ff8291',event:'#4fcc97',training:'#4fcc97'}[x.type]||'#76afff',t=`${x.title} ${x.extra||''}`;
 const k=/visit/i.test(t)?'pin':x.type==='contest'||/contest/i.test(t)?'trophy':x.type==='training'||/\bTLI\b|training/i.test(t)?'cap':x.type==='conference'||/\bDOT\b|conference|meeting/i.test(t)?'people':/charter|new club|prospect/i.test(t)?'flag':x.type==='deadline'?'check':'calendar';
 return lineIcon(LIP(k),col,'v744-ki');
}
function keyDatesSlide(){""")
swap(" const last=items.find(x=>x.type==='training'&&x.date===d.tliEnd);\n if(last){last.title+='; training window (Nov–Feb) closes';last.who='All clubs';}\n else items.push({date:d.tliEnd,title:'Officer training window closes (Nov–Feb)',who:'All clubs',type:'deadline',rank:2});",
     " items.push({date:d.tliEnd,title:'TLI window closes',who:'All clubs',extra:'Nov–Feb training window',type:'deadline',rank:2},{date:d.clubContests,label:`Late ${mn(+d.clubContests.slice(5,7)-1).slice(0,3)}`,title:'Club contests begin',who:'Division G · All clubs',type:'contest',rank:1});")
swap("visitR2Start:'2027-02-01', yearEnd:'2027-06-30'}", "visitR2Start:'2027-02-01', clubContests:'2027-01-25', yearEnd:'2027-06-30'}")
swap(" items.forEach(x=>x.label=x.label||prettyDate(x.date).replace(/ \\d{4}$/,''));", r""" items.forEach(x=>{const parts=String(x.title).split(';').map(v=>v.trim()),tails=parts.slice(1);let h=parts[0];const m=/^(.*?)\s+[—–]\s+(.+)$/.exec(h);if(m){h=m[1];tails.unshift(m[2]);}x.title=h;x.extra=[x.extra,...tails].filter(Boolean).join(' · ');});
 items.forEach(x=>x.label=x.label||prettyDate(x.date).replace(/ \d{4}$/,''));""")
swap("<div class=\"v729-what\">${E(x.title)}</div>", "<div class=\"v729-what\">${keyIcon(x)}<span>${E(x.title)}</span></div>")
assert html.count("[x.where,x.who]") == 2
html = html.replace("[x.where,x.who]", "[x.where,x.who,x.extra]")


# 14. Key dates: contests read their date and place from the Contest Update records
swap("  const title=c.level==='Division'?'Division contest':c.level==='Area'?`Area contest ${c.coverage||c.area||''}`:c.title||'Contest';\n  const who=c.level==='Area'?`Areas ${c.coverage||c.area||''}`:c.coverage||c.level||'Division G';\n  const item={title,who,where:where(c),type:'contest',rank:1};\n  if(inRange(c.date))items.push({...item,date:c.date,label:prettyDate(c.date).replace(/ \\d{4}$/,'')});",
"  const cover=String(c.coverage||c.area||(/g(\\d)g(\\d)/i.exec(String(c.id||''))||[]).slice(1).map(n=>'G'+n).join(' + ')||'').trim();\n  const title=c.level==='Division'?'Division contest':c.level==='Area'?'Area contest':c.title||'Contest';\n  const place=[c.city||c.venue].filter(v=>v&&v!=='TBA').join(''),who=c.level==='Area'?[cover,place].filter(Boolean).join(' · '):[place,c.coverage||c.level||'Division G'].filter(Boolean).join(' · ');\n  const item={title,who,where:'',type:'contest',rank:1};\n  const wd=iso=>['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date(+iso.slice(0,4),+iso.slice(5,7)-1,+iso.slice(8,10)).getDay()];\n  if(inRange(c.date))items.push({...item,date:c.date,label:prettyDate(c.date).replace(/ \\d{4}$/,'')});")
swap("label:`End ${prettyDate(`${end[2]}-0${m}-01`).split(' ')[1]}`}","label:`Late ${prettyDate(`${end[2]}-0${m}-01`).split(' ')[1]}`}")
# Sidoarjo meets in person (seed only; the live record is already set)
assert MEMBER or html.count("city:'Sidoarjo', island:'East Java', mode:'TBD'")==2
html=html.replace("city:'Sidoarjo', island:'East Java', mode:'TBD'","city:'Sidoarjo', island:'East Java', mode:'In-person'")


# 15. No small-print footnotes on the slides: the text moves to the PowerPoint speaker notes (hidden .v744-pnote)
n1=html.count('<div class="v728-note v744-note">');html=html.replace('<div class="v728-note v744-note">','<div class="v744-pnote" hidden>')
html,n2=re.subn(r'<div class="v728-note">(?!\+ )','<div class="v744-pnote" hidden>',html)
print('footnotes moved to speaker notes:',n1,n2)
swap("const s=pptx.addSlide();s.background={color:bg.color};draw(pptx,s,slideEl.querySelector('.v728-canvas'));}",
 "const s=pptx.addSlide();s.background={color:bg.color};draw(pptx,s,slideEl.querySelector('.v728-canvas'));const pn=[...slideEl.querySelectorAll('.v744-pnote')].map(x=>x.textContent.trim()).filter(Boolean).join('\\n');if(pn&&s.addNotes)s.addNotes(pn);}")
# Slide 7: before the Distinguished results start, the column says so instead of showing empty pills
swap("const cell=([have,need,,tone])=>`<div class=\"v744-req${have>=need?' ok':''}\">",
 "const early=new Date().toISOString().slice(0,7)<hdgDeadlines().paidClubs.slice(0,7);\n  const cell=([have,need,,tone])=>tone==='gold'&&early&&have===0?`<div class=\"v744-req\"><div class=\"v728-strong\">${have}/${need}</div><div class=\"v728-dim\">From ${mn(+hdgDeadlines().paidClubs.slice(5,7)-1)}</div></div>`:`<div class=\"v744-req${have>=need?' ok':''}\">")


# 16. Member build only: Profile is a read-only card (name, email), not the leadership directory
if MEMBER:
    swap("<small>Your leadership card and photo</small>", "<small>Your name and email</small>")
    swap("if(a==='profile'){goTab('community');setTimeout(()=>{try{showCommunityPanel('council');}catch(_){}},60);}",
         r"""if(a==='profile'){const m=me(),old=document.getElementById('v744-profile');if(old)old.remove();
   if(!document.getElementById('v744-profile-style')){const st=document.createElement('style');st.id='v744-profile-style';st.textContent='#v744-profile{position:fixed;inset:0;z-index:99999;display:grid;place-items:center;background:rgba(5,15,40,.55)}#v744-profile .v744-pf{background:#16336b;color:#fff;border:1px solid rgba(255,255,255,.2);border-radius:18px;padding:26px 34px;min-width:300px;max-width:90vw;text-align:center;display:grid;gap:6px;justify-items:center;box-shadow:0 20px 60px rgba(0,0,0,.45)}#v744-profile .v744-pfav{width:64px;height:64px;border-radius:50%;background:#4a7bd8;display:grid;place-items:center;font-size:28px;font-weight:800}#v744-profile .v744-pfn{font-size:20px;font-weight:800;margin-top:6px}#v744-profile .v744-pfm,#v744-profile .v744-pfr{font-size:14px;opacity:.8}#v744-profile .v744-pfx{margin-top:12px;border:1px solid rgba(255,255,255,.3);background:transparent;color:#fff;border-radius:10px;padding:8px 18px;font:inherit;cursor:pointer}';document.head.appendChild(st);}
   const o=document.createElement('div');o.id='v744-profile';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Your profile');
   o.innerHTML='<div class="v744-pf"><div class="v744-pfav">'+esc2((m.name||'?').trim().charAt(0).toUpperCase())+'</div><div class="v744-pfn">'+esc2(m.name)+'</div><div class="v744-pfm">'+esc2(m.email||'Working offline')+'</div><div class="v744-pfr">'+esc2(m.role)+'</div><button type="button" class="v744-pfx">Close</button></div>';
   const shut=()=>o.remove();o.addEventListener('click',e=>{if(e.target===o||e.target.classList.contains('v744-pfx'))shut();});document.addEventListener('keydown',function k(e){if(e.key==='Escape'){shut();document.removeEventListener('keydown',k);}});
   document.body.appendChild(o);}""")

# 7. App-wide plain wording for the short "1 Jul base" strings
for old, new in (("of 1 Jul base", "of July membership"), ("vs 1 Jul base", "vs July"), ("<p>1 July base compared with", "<p>July membership compared with"), ("of 1 Jul membership base", "of July membership")):
    n_ = html.count(old); assert n_ >= 1, old; html = html.replace(old, new); print('replaced', old, n_)

close = html.rfind('</body>')
assert close > 0 and re.fullmatch(r'</body>\s*</html>\s*', html[close:])
html = html[:close] + '<style id="v744-situation-style">\n' + (here / 'v744' / 'situation.css').read_text() + '</style>\n' + html[close:]

for name in ('Hello Division G! v743', 'v743-community', 'v743-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v743', 'v744'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
