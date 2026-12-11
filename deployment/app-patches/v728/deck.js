/* v728 (owner request): the situation report deck, rebuilt. Every figure comes from the same functions the Overview, TLI,
   Recognition and Contest pages use (the Overview cards via hdgOverviewKpis, renewal outlook via __v728Renewal, "Needs
   attention" via __v728Attention, TLI credit via __v728Tli), so the deck cannot drift from the app. Slides are drawn on a
   fixed 1280×720 canvas scaled to the screen; the PowerPoint export reads the same drawn slides. */
(function(){
'use strict';
if(window.__hdgV728)return;window.__hdgV728=true;
const el=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const P=(a,b)=>Math.round(a/Math.max(1,b)*100);
const plural=(k,word,many)=>`${k} ${k===1?word:(many||word+'s')}`;
const signed=v=>`${v>0?'+':v<0?'−':''}${Math.abs(v)}`;
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
const toneMar=v=>v>=75?'green':v>=50?'gold':'red';

/* ---------- shared facts ---------- */
function stamps(){
 const d=new Date(db.updated);
 const updated=isNaN(d)?String(db.updated||'—'):d.toLocaleString('en-GB',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}).replace(',','');
 const snap=(db.membershipImports||[])[0]?.date||latestMembershipSnapshotDate();
 return {updated,snapshot:snap?prettyDate(snap):'not imported yet'};
}

/* ---------- building blocks ---------- */
const bar=(pc,tone)=>`<div class="v728-bar"><div class="v728-fill t-${tone}" style="width:${Math.max(0,Math.min(100,pc))}%"></div></div>`;
const tile=({label,value,sub,tone='accent',pc,foot})=>`<div class="v728-tile b-${tone}"><div class="v728-label">${E(label)}</div><div class="v728-value">${E(value)}</div>${sub?`<div class="v728-sub">${E(sub)}</div>`:''}${pc==null?'':bar(pc,tone)}${foot?`<div class="v728-foot">${E(foot)}</div>`:''}</div>`;
const table=(cols,head,rows,cls='')=>`<div class="v728-table ${cls}" style="--cols:${cols}"><div class="v728-tr v728-th">${head.map(h=>`<div>${E(h)}</div>`).join('')}</div>${rows.map(r=>`<div class="v728-tr">${r.map(c=>`<div>${c}</div>`).join('')}</div>`).join('')}</div>`;
const ratio=(a,b,tone)=>`<div class="v728-ratio"><div class="v728-num"><span class="v728-strong">${a}/${b}</span> <span class="v728-dim">${P(a,b)}%</span></div>${bar(P(a,b),tone||toneMar(P(a,b)))}</div>`;
const name=(a,b)=>`<div class="v728-strong">${E(a)}</div>${b?`<div class="v728-dim">${E(b)}</div>`:''}`;
const empty=(title,text)=>`<div class="v728-empty"><div class="v728-empty-t">${E(title)}</div><div class="v728-dim">${E(text)}</div></div>`;
const slide=(kicker,headline,body,sub='')=>({kind:'page',html:`<div class="v728-head"><div class="v728-kicker">${E(kicker)}</div><div class="v728-headline">${E(headline)}</div>${sub?`<div class="v728-lede">${E(sub)}</div>`:''}</div><div class="v728-body">${body}</div>`});

/* ---------- slides shared by both decks ---------- */
function glance(area){
 const clubs=area?db.clubs.filter(c=>c.area===area):db.clubs;
 const cards=hdgOverviewKpis(area);
 const good=clubs.filter(c=>clubAnalytics(c).goodStanding).length,risk=clubs.filter(c=>isSuspensionRisk(c)).length;
 const tones={green:'green',red:'red',cyan:'teal',blue:'accent'};
 const body=`<div class="v728-tiles v728-3">${cards.map(c=>tile({label:c.label,value:c.value,sub:c.sub,tone:tones[c.tone]||'accent',pc:c.progress,foot:`${c.progressText} · ${c.progress}%`})).join('')}</div>`;
 return slide(area?`Area ${area} at a glance`:'Division G at a glance',`${good} of ${clubs.length} clubs are in good standing; ${risk?plural(risk,'club')+' at suspension risk':'none at suspension risk'}`,body);
}
function attentionRows(area){
 const a=__v728Attention();
 return a.items.filter(x=>!area||x.c.area===area).map(x=>({name:x.c.name,area:x.c.area,kind:x.p.kind,fact:a.fact(x)}));
}
const KINDS=[['risk','Suspension risk','red'],['recovery','Membership recovery','gold'],['renewal','Renewal watch','accent']];
function recognitionRows(area){
 const {rows}=recognitionUnifiedRows();
 return rows.filter(r=>!area||r.entity===`Area ${area}`);
}
const TIER={d:'Distinguished',s:'Select Distinguished',p:"President's Distinguished"};
function recognitionTable(rows){
 const out=rows.map(row=>{
  const key=recognitionNextTier(row),ready=recognitionCurrentReadiness(row,key),t=recognitionTarget(row,key),d=row.data,met=recognitionTierMet(d,key,row.isDivision),blocked=!!recognitionRosterLimit(row,key);
  const reqs=[['Paid clubs',d.paid,t.paidTarget],['Distinguished',d.dist,t.distTarget]];
  if(!row.isDivision)reqs.push(['Visits R1',d.round1Count,t.visitTarget],['Visits R2',d.round2Count,t.visitTarget]);
  const locked=['d','s','p'].filter(k=>recognitionRosterLimit(row,k)).map(k=>TIER[k].replace(' Distinguished',k==='d'?' Distinguished':''));
  return [name(row.entity.replace(/^Area /,''),locked.length?`Out of reach: ${locked.join(', ')}`:`${d.base} clubs`),
   `<div class="v728-strong">${E(TIER[key])}</div><div class="v728-dim">${met?'Target met':blocked?'Out of reach':plural(reqs.filter(r=>r[1]<r[2]).length,'requirement')+' left'}</div>`,
   `<div class="v728-ratio"><div class="v728-num"><span class="v728-strong">${ready}%</span> <span class="v728-dim">ready</span></div>${bar(ready,blocked?'grey':met?'green':'accent')}</div>`,
   `<div class="v728-reqs">${reqs.map(([k,have,need])=>`<div class="v728-req${have>=need?' ok':''}"><div class="v728-dim">${k}</div><div class="v728-strong">${have>=need?'✓ ':''}${have}/${need}</div></div>`).join('')}</div>`];
 });
 return table('1.5fr 1.5fr 1.2fr 3.4fr',['Unit','Next target','Readiness','Requirements'],out,'v728-recog');
}
/* Takeovers: a pipeline entry that says it takes over a club we already have. */
function takeovers(){
 return (db.prospects||[]).map(p=>{const text=`${p.name||''} ${p.notes||''}`;if(!/take[- ]?over/i.test(text))return null;const club=(db.clubs||[]).find(c=>c.name&&text.includes(c.name));return club?{p,club}:null;}).filter(Boolean);
}
const takeoverNote=clubName=>{const t=takeovers().find(x=>x.club.name===clubName);return t?`Planned takeover → ${t.p.city||'new location'}`:'';};

/* Club awards, worked out with the app's own engine (hdgClubAwardLevel, the one clubRecognition uses). */
const AWARDS=['Distinguished','Select Distinguished',"President's Distinguished",'Smedley Distinguished'];
const rank=level=>AWARDS.indexOf(level)+1;
const goalsFor=r=>{for(let g=0;g<=10;g++)if(rank(hdgClubAwardLevel(1000,1000,g,true))>=r)return g;return 10;};
const membersFor=(m,net,r)=>{for(let k=0;k<=60;k++)if(rank(hdgClubAwardLevel(m+k,net+k,goalsFor(r),true))>=r)return k;return 60;};
function clubOutlook(c){
 const rec=clubRecognition(c),official=clubOfficialRecognition(c),level=official||(rec.distinguished?rec.level:''),state=rec.cspStatus.state;
 const goals=Math.max(0,goalsFor(1)-rec.goals),members=membersFor(rec.members,rec.net,1);
 const ready=[...AWARDS].reverse().find(a=>membersFor(rec.members,rec.net,rank(a))===0)||'';
 const needs=[goals?plural(goals,'goal'):'',members?plural(members,'member'):''].filter(Boolean).join(' and ');
 const plan=state==='credited'?'':state==='pending'?'Success Plan due':'Success Plan not confirmed';
 return {c,rec,level,ready,gap:goals+members+(plan?1:0),group:level?'done':state==='missed'?'out':'reach',needs:[needs?`Needs ${needs}`:'',plan].filter(Boolean).join(' · ')||'All thresholds met'};
}
function distinguishedSlide(area){
 const all=(db.clubs||[]).filter(c=>!area||c.area===area).map(clubOutlook);
 const by=(a,b)=>a.gap-b.gap||b.rec.goals-a.rec.goals||b.rec.members-a.rec.members||a.c.name.localeCompare(b.c.name);
 const done=all.filter(x=>x.group==='done').sort((a,b)=>rank(b.level)-rank(a.level)||by(a,b)),reach=all.filter(x=>x.group==='reach').sort(by),out=all.filter(x=>x.group==='out');
 const rows=[...done,...reach];
 const first=reach[0];
 const head=`${done.length?plural(done.length,'club')+' Distinguished so far; ':''}${reach.length} ${done.length?'more ':'of '+all.length+' clubs '}can still make it${first?`; closest: ${first.c.name}`:''}`;
 const body=`<div class="v728-tli-top">${[['Already Distinguished',done.length,'green'],['Within reach',reach.length,'gold'],['Out of reach this year',out.length,'grey']].map(([l,v,t])=>`<div class="v728-count b-${t}"><div class="v728-count-n">${v}</div><div class="v728-label">${l}</div></div>`).join('')}</div>
 <div class="v728-dclubs${rows.length>14?' dense':''}" style="--rows:${Math.max(1,Math.ceil(rows.length/2))}">${rows.map(x=>`<div class="v728-dclub ${x.group}"><div class="v728-dname"><div class="v728-club-n">${E(x.c.name)} <span class="v728-dim">${E(x.c.area||'')}</span></div><div class="v728-dneed">${E(x.group==='done'?x.level:x.needs)}${x.group==='reach'&&rank(x.ready)>1?` <span class="v728-dim">· members ready for ${E(x.ready.replace(' Distinguished',''))}</span>`:''}</div></div><div class="v728-dnum"><div class="v728-label">Goals</div><div class="v728-strong">${x.rec.goals}/${goalsFor(1)}</div></div><div class="v728-dnum"><div class="v728-label">Members</div><div class="v728-strong">${x.rec.members} <span class="v728-dim">${signed(x.rec.net)}</span></div></div></div>`).join('')||'<div class="v728-dim">No club can still reach it this year.</div>'}</div>
 ${out.length?`<div class="v728-note">Out of reach this year (Club Success Plan deadline missed): ${out.map(x=>E(x.c.name)).join(', ')}.</div>`:''}
 <div class="v728-note">${E(CLUB_RULE)}</div>`;
 return slide('Potential Distinguished clubs',head,body);
}

const CLUB_RULE='Club awards 2026–27: Distinguished 5 goals with 20 members or +3 · Select 7 with 20 or +5 · President’s 9 with 20 members · Smedley 10 with 25.';

const meter=(label,count,need)=>{const ok=count>=need;return `<div class="v728-meter${ok?' ok':''}" aria-label="${label}: ${count} of 7 officer roles trained"><div class="v728-meter-t"><span class="v728-dim">${label}</span> <span class="v728-strong">${ok?'✓ ':''}${count}/7</span></div><div class="v728-seats">${Array.from({length:7},(_,i)=>`<div class="v728-seat${i<count?' on':''}"></div>`).join('')}</div></div>`;};
const sessionState=t=>{
 if(t.status==='Completed')return ['Completed'+(n(t.officers)>0?` · ${n(t.officers)} officer attendances`:''),'green'];
 if(t.date&&String(t.date)<today())return ['Date passed · status not updated','gold'];
 return [t.date?(t.status||'Planned'):'Date to be set','accent'];
};
function tliSlide(area){
 const {g,NEED}=__v728Tli();
 const groups=[['Earned',g.earned,'green'],['Almost there',g.almost,'gold'],['Too far',g.far,'grey']];
 const clubs=groups.flatMap(([label,rows,tone])=>rows.map(r=>({...r,label,tone})));
 const sessions=(area?roleScopedTlis():[...(db.tlis||[])]).sort((a,b)=>String(a.date||'9999').localeCompare(String(b.date||'9999')));
 const shown=[...sessions.filter(t=>t.date&&String(t.date)<today()).slice(-3),...sessions.filter(t=>!t.date||String(t.date)>=today()).slice(0,2)].slice(-4);
 const body=`<div class="v728-tli-top">${groups.map(([label,rows,tone])=>`<div class="v728-count b-${tone}"><div class="v728-count-n">${rows.length}</div><div class="v728-label">${label}</div></div>`).join('')}<div class="v728-tli-rule">A club earns TLI credit with at least ${NEED} of its 7 officer roles trained at TLI 1 and at TLI 2.</div></div>
 <div class="v728-clubs${clubs.length>16?' dense':''}">${clubs.map(r=>`<div class="v728-club b-${r.tone}"><div class="v728-club-n">${E(r.name)}</div>${meter('TLI 1',r.t1,NEED)}${meter('TLI 2',r.t2,NEED)}</div>`).join('')}</div>
 <div class="v728-sessions">${shown.map(t=>{const [state,tone]=sessionState(t);return `<div class="v728-session b-${tone}"><div class="v728-strong">${E(t.name)}</div><div class="v728-dim">${E(t.date?prettyDate(t.date):'TBD')}</div><div class="v728-state t-${tone}-text">${E(state)}</div></div>`;}).join('')||'<div class="v728-dim">No TLI sessions recorded.</div>'}</div>`;
 return slide('Officer training',`${plural(g.earned.length,'club')} ${g.earned.length===1?'has':'have'} earned TLI credit; ${g.almost.length} almost there, ${g.far.length} still far`,body);
}

/* ---------- promotion ---------- */
/* The iPhone is the hero: four screens in the iPhone app's own style, looping by CSS only. Inactive slides are not displayed,
   so the loop stops there; reduced motion and the PowerPoint export show the first screen. All names and numbers are made up. */
const ICON={overview:'<path d="M4 20V10M10 20V4M16 20v-7M2 20h20"/>',people:'<circle cx="9" cy="8" r="3"/><path d="M3 20c0-4 3-6 6-6s6 2 6 6M16 6a3 3 0 0 1 0 6M18 20c0-3-1-5-3-5.6"/>',timer:'<circle cx="12" cy="13" r="8"/><path d="M12 13V9M9 2h6"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'};
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
function phoneMock(){
 const tile=(l,v,d,t)=>`<div class="i-card i-tile"><div class="i-eyebrow">${l}</div><div class="i-metric">${v}</div><div class="i-cap i-${t}">${d}</div></div>`;
 const area=(l,w,t)=>`<div class="i-area"><div class="i-cap">${l}</div><div class="i-track"><div class="i-grow i-bg-${t}" style="width:${w}%"></div></div><div class="i-cap">${w}%</div></div>`;
 const clubRow=(n,d,pill,t,extra='')=>`<div class="i-card i-row${extra?' i-open':''}"><div class="i-rowtop"><div class="i-chip i-bg-${t}"></div><div class="i-grow1"><div class="i-title">${n}</div><div class="i-cap">${d}</div></div><div class="i-pill i-${t}">${pill}</div></div>${extra}</div>`;
 const meet=(d,m,n,t,i)=>`<div class="i-card i-meet" style="--i:${i}"><div class="i-date"><div class="i-cap">${m}</div><div class="i-day">${d}</div></div><div class="i-bar i-bg-${t}"></div><div class="i-grow1"><div class="i-title">${n}</div><div class="i-cap">19:00 · Meeting room</div></div></div>`;
 const head=(t,sub)=>`<div class="i-nav"><div class="i-large">${t}</div><div class="i-cap">${sub}</div></div>`;
 const screens=[
  `${head('Division X','Sample district · Sample year')}<div class="i-scroll"><div class="i-card i-hero"><div class="i-herotitle">Hello Alex!</div><div class="i-cap">Tuesday 19 May</div><div class="i-next"><div class="i-bar i-bg-gold"></div><div><div class="i-cap i-accent">Next · today</div><div class="i-title">Harbour Speakers · 19:00</div></div></div></div><div class="i-grid">${tile('Members','128','+9 since July','green')}${tile('Renewed','82%','to March','green')}${tile('Good standing','9/10','clubs','accent')}${tile('Attention','2','clubs','gold')}</div><div class="i-card"><div class="i-section">Area readiness</div>${area('X1',92,'green')}${area('X2',78,'green')}${area('X3',61,'gold')}</div></div>`,
  `${head('Clubs','10 clubs · Division X')}<div class="i-seg"><div class="i-segon">All</div><div>X1</div><div>X2</div><div>X3</div></div>${clubRow('Harbour Speakers','X1 · 24 members','Good','green')}${clubRow('Lantern Club','X2 · 11 members','Rising','accent','<div class="i-detail"><div class="i-stats"><div><div class="i-metric">4/10</div><div class="i-cap">DCP goals</div></div><div><div class="i-metric">86%</div><div class="i-cap">Renewed</div></div><div><div class="i-metric">+3</div><div class="i-cap">Growth</div></div></div><div class="i-track"><div class="i-grow i-bg-green" style="width:86%"></div></div></div>')}${clubRow('Orchard Voices','X3 · 7 members','1 to go','gold')}${clubRow('Summit Talkers','X1 · 19 members','Good','green')}`,
  `${head('Timer','Prepared speech · 5 to 7 minutes')}<div class="i-card i-timer"><div class="i-ringbox"><svg class="i-ring" viewBox="0 0 120 120" aria-hidden="true"><circle class="i-ringbg" cx="60" cy="60" r="52"/><circle class="i-ringfg" cx="60" cy="60" r="52" pathLength="100"/></svg><div class="i-time">05:42</div></div><div class="i-title">Jamie Sample</div><div class="i-cap">Speaker 2 of 3</div><div class="i-lights"><div class="i-light i-bg-green"></div><div class="i-light i-bg-gold"></div><div class="i-light i-bg-red"></div></div></div><div class="i-button">Finish and record</div>`,
  `${head('Calendar','Upcoming meetings')}${meet('19','MAY','Harbour Speakers','gold',0)}${meet('21','MAY','Lantern Club','green',1)}${meet('26','MAY','Orchard Voices','accent',2)}${meet('28','MAY','Summit Talkers','red',3)}${meet('02','JUN','Harbour Speakers','gold',4)}`];
 const tabs=[['Overview','overview'],['Directory','people'],['Community','timer'],['Calendar','calendar']];
 return `<div class="v728-phone" role="img" aria-label="The Hello Division G iPhone app showing sample screens"><div class="v728-pscreen"><div class="i-status"><div>9:41</div><div class="i-island"></div><div class="i-battery"></div></div><div class="i-stage">${screens.map((html,i)=>`<div class="i-screen i-s${i+1}" style="--d:${i?i*5-20:0}s">${html}</div>`).join('')}</div><div class="i-tabbar"><div class="i-tabpill"></div>${tabs.map(([l,k],i)=>`<div class="i-tab" style="--d:${i?i*5-20:0}s">${icon(k)}<div class="i-tablabel">${l}</div></div>`).join('')}</div></div></div>`;
}
function promo(){
 const kpi=(l,v,t)=>`<div class="m-kpi"><div class="m-l">${l}</div><div class="m-v">${v}</div><div class="m-bar"><div class="m-fill t-${t}" style="width:${t==='green'?82:t==='gold'?54:68}%"></div></div></div>`;
 const row=(l,w,t)=>`<div class="m-row"><div class="m-l">${l}</div><div class="m-bar"><div class="m-fill t-${t}" style="width:${w}%"></div></div></div>`;
 const mac=`<div class="v728-mac"><div class="v728-screen"><div class="m-side"><div class="m-logo">H</div><div class="m-nav on"></div><div class="m-nav"></div><div class="m-nav"></div><div class="m-nav"></div><div class="m-nav"></div></div><div class="m-main"><div class="m-title">Division overview</div><div class="m-kpis">${kpi('Members','128','accent')}${kpi('Renewed','82%','green')}${kpi('Clubs on track','9','gold')}</div><div class="m-cols"><div class="m-panel"><div class="m-h">Area readiness</div>${row('Area X1',92,'green')}${row('Area X2',78,'green')}${row('Area X3',61,'gold')}</div><div class="m-panel"><div class="m-h">Next meeting</div><div class="m-big">Tue 19</div><div class="m-l">Harbour Speakers</div><div class="m-btn">Present slides</div></div></div></div></div><div class="v728-hinge"></div></div>`;
 const benefits=[['iPhone app (beta)','The same picture in your pocket.'],['Live dashboard','Membership, renewals and club health in one place.'],['Meeting tools','Agenda, slides, timer and voting from one WhatsApp roster.'],['Private Projects','Plan your own tasks; only you can see them.']];
 return {kind:'promo',html:`<div class="v728-promo"><div class="v728-pitch"><div class="v728-kicker">Hello Division G!</div><div class="v728-slogan">Your Division,<br>in your pocket.</div><div class="v728-benefits">${benefits.map(([t,d],i)=>`<div class="v728-benefit"><div class="v728-bnum">${i+1}</div><div><div class="v728-strong">${t}</div><div class="v728-dim">${d}</div></div></div>`).join('')}</div></div>${mac}${phoneMock()}<div class="v728-fine">Illustrative screens with sample data.</div></div>`};
}

function cover(kind,kicker,title,sub,foot){
 const logo=document.querySelector('.logo-card img')?.src||'';
 const s=stamps();
 return {kind,html:`<div class="v728-cover">${logo?`<img class="v728-logo" src="${logo}" alt="Division G">`:''}<div class="v728-kicker">${E(kicker)}</div><div class="v728-title">${E(title)}</div><div class="v728-cover-sub">${E(sub)}</div>${kind==='title'?`<div class="v728-stamps"><div class="v728-stamp"><div class="v728-label">Dashboard updated</div><div class="v728-strong">${E(s.updated)}</div></div><div class="v728-stamp"><div class="v728-label">Membership snapshot</div><div class="v728-strong">${E(s.snapshot)}</div></div></div>`:''}<div class="v728-by">${E(foot)}</div></div>`};
}

/* ---------- Division deck ---------- */
function divisionDeck(u){
 const clubs=db.clubs||[],areas=db.areas||[],director=u.name||'Division G Director';
 const stats=areas.map(a=>({a,s:areaStats(a.code)}));
 const ren=__v728Renewal();
 const out=[cover('title','Toastmasters · District 87 · Region 9','Division G Situation Report',`${director} · ${u.label||'Division G Director'} · 2026–2027`,'Provided by Hello Division G!'),glance('')];

 /* areas */
 const order=[...stats].sort((x,y)=>y.s.renewal-x.s.renewal),best=order[0],worst=order[order.length-1];
 const areaHead=!best?'No areas yet':best.s.renewal===worst.s.renewal?`All areas are at ${best.s.renewal}% renewed to March 2027`:`${best.a.code} leads renewals at ${best.s.renewal}%; ${worst.a.code} has the most ground to make up at ${worst.s.renewal}%`;
 out.push(slide('Area readiness',areaHead,`<div class="v728-areas">${stats.map(({a,s})=>{const d=s.members-s.base;return `<div class="v728-area"><div class="v728-area-code">${E(a.code)}</div><div class="v728-dim v728-director">${E(a.director||'Area Director')}</div>
  <div class="v728-area-pct t-${toneMar(s.renewal)}-text">${s.renewal}%</div><div class="v728-label">Renewed until Mar 2027</div>${bar(s.renewal,toneMar(s.renewal))}<div class="v728-dim">${s.secured} of ${s.base} members</div>
  <div class="v728-rule"></div><div class="v728-label">Good standing</div><div class="v728-mid">${s.goodStanding}/${s.clubs.length} clubs</div><div class="v728-pips">${s.clubs.map(c=>`<div class="v728-pip t-${isSuspensionRisk(c)?'red':clubAnalytics(c).goodStanding?'green':'gold'}"></div>`).join('')}</div>
  <div class="v728-rule"></div><div class="v728-label">Members now · 1 Jul base</div><div class="v728-mid">${s.members} · ${s.base} <span class="t-${d<0?'red':d>0?'green':'grey'}-text">${signed(d)}</span></div></div>`;}).join('')}</div>`));

 /* visits and plans */
 const done=r=>clubs.filter(c=>clubVisitCompleted(c,r)).length,csp=list=>list.filter(c=>clubCspRecognitionStatus(c).state==='credited').length;
 out.push(slide('Visits and Club Success Plans',`Round 1 visits are in for ${done(1)} of ${clubs.length} clubs, Round 2 for ${done(2)}`,
  table('2.2fr 1.6fr 1.6fr 1.6fr 1.6fr',['Area','Visits · Round 1','Visits · Round 2','Success Plans','Paid in October'],areas.map(a=>{const l=clubs.filter(c=>c.area===a.code);return [name(a.code,a.director||''),ratio(l.filter(c=>clubVisitCompleted(c,1)).length,l.length),ratio(l.filter(c=>clubVisitCompleted(c,2)).length,l.length,'accent'),ratio(csp(l),l.length),ratio(l.filter(currentPaidClub).length,l.length)];}),'v728-tall')
  +`<div class="v728-note">Detailed Round 1 reports stored in the app: ${presentationVisitReports(1).length}. Club Success Plans credited: ${csp(clubs)} of ${clubs.length}.</div>`));

 /* renewal */
 const mar=clubs.reduce((s,c)=>s+mar27SecuredCount(c),0);
 out.push(slide('Membership and renewal',`${mar} of ${ren.base} July members are renewed to March 2027 (${P(mar,ren.base)}%)`,
  `<div class="v728-tiles v728-3 v728-short">${tile({label:'Paid in October',value:`${ren.paid}/${ren.total}`,sub:'clubs',tone:'green'})}${tile({label:'Paid to Sep 2027',value:`${ren.sep}`,sub:`of ${ren.base} members · ${P(ren.sep,ren.base)}%`,tone:'accent'})}${tile({label:'Clubs with 8+ paid to Sep 2027',value:`${ren.ready}/${ren.total}`,sub:'ready for the April cycle',tone:'teal'})}</div>`
  +table('1.2fr 2.4fr 2.4fr 1fr',['Area','Paid to Mar 2027','Paid to Sep 2027','Clubs at 8+'],ren.areas.map(a=>[name(a.code),ratio(a.mar,a.base),ratio(a.sep,a.base,'accent'),`<div class="v728-strong">${a.ready}/${a.n}</div>`]))
  +'<div class="v728-note">Early figures: most Sep 2027 renewals come nearer April, so low numbers now are normal. Compared with 1 July members.</div>'));

 /* attention */
 const rows=attentionRows(''),gap=__v728Attention().d.gap;
 out.push(slide('Needs attention',rows.length?`${plural(rows.length,'club')} ${rows.length===1?'needs':'need'} attention${gap?`; ${plural(gap,'member')} would close the recovery gap`:''}`:'No club needs urgent attention',
  rows.length?`<div class="v728-kinds">${KINDS.map(([kind,label,tone])=>{const l=rows.filter(r=>r.kind===kind);return `<div class="v728-kind b-${tone}"><div class="v728-kind-t"><span>${label}</span> <span class="t-${tone}-text">${l.length}</span></div>${l.slice(0,6).map(r=>`<div class="v728-item"><div class="v728-strong">${E(r.name)}</div><div class="v728-dim">${E(r.area)} · ${E(r.fact)}</div>${takeoverNote(r.name)?`<div class="v728-takeover">${E(takeoverNote(r.name))}</div>`:''}</div>`).join('')||'<div class="v728-dim">None</div>'}${l.length>6?`<div class="v728-dim">+ ${l.length-6} more</div>`:''}</div>`;}).join('')}</div>`:empty('All clear','No suspension risk, recovery or weak renewal position right now.')));

 /* recognition */
 const recog=recognitionRows(''),closest=closestDistinguishedArea(recog);
 out.push(slide('Recognition progress',closest?`${closest.entity.replace(/^Area /,'')} is closest to Distinguished, ${recognitionCurrentReadiness(closest,'d')}% ready`:'No area can reach Distinguished with the current roster',
  recognitionTable(recog)+`<div class="v728-note">Clubs with an official award so far: ${clubs.filter(c=>!!clubOfficialRecognition(c)).length}. Which clubs can still get there is on the next slide.</div>`));
 out.push(distinguishedSlide(''));

 /* growth */
 const leads=db.prospects||[],moves=takeovers(),moveOf=p=>moves.find(x=>x.p.id===p.id),fresh=leads.filter(p=>!moveOf(p)),near=fresh.filter(p=>p.stage==='Demo meeting'||p.stage==='Planning').length;
 out.push(slide('Potential new clubs',leads.length?`${plural(fresh.length,'possible new club')}${moves.length?`, ${plural(moves.length,'planned takeover')}`:''}; ${near} in demo or planning`:'No new club leads recorded yet',
  leads.length?`<div class="v728-leads${leads.length>4?' v728-3':''}">${leads.slice(0,6).map(p=>{const tone=p.stage==='Demo meeting'?'green':p.stage==='Planning'?'gold':'accent';return `<div class="v728-lead b-${tone}"><div class="v728-state t-${tone}-text">${E(p.stage||'Lead')}</div>${moveOf(p)?`<div class="v728-takeover">Takeover · ${E(moveOf(p).club.name)} (${E(moveOf(p).club.area||'')})</div>`:''}<div class="v728-mid">${E(p.name)}</div><div class="v728-dim">${E([p.city,p.island,p.mode].filter(Boolean).join(' · ')||'Location to be set')}</div><div class="v728-dim">Lead: ${E(p.lead||'to be named')}</div>${p.notes?`<div class="v728-clamp">${E(p.notes)}</div>`:''}</div>`;}).join('')}</div>${leads.length>6?`<div class="v728-note">+ ${leads.length-6} more in Community.</div>`:''}`:empty('Nothing in the pipeline yet','Leads added to the growth pipeline appear here.')));

 out.push(tliSlide(''),contestSlide(),promo(),cover('thanks','Toastmasters · District 87 · Region 9','Thank you',`${director} · ${u.label||'Division G Director'}`,'Situation report provided by Hello Division G!'));
 return out;
}

function contestSlide(){
 ensureContestResults();
 const events=[...(db.contests||[])].sort((a,b)=>String(a.date||'9999').localeCompare(String(b.date||'9999')));
 const next=events.find(c=>c.date&&String(c.date)>=today());
 const areas=db.areas||[];
 const rows=CONTEST_CATEGORIES.map(cat=>{
  const reps=areas.map(a=>{const r=contestResult('area',a.code,cat);return automaticAreaRepresentatives(r).slice(0,areaRepresentativeLimit()).map(p=>contestPlacementName(r,p)).filter(Boolean);});
  const div=contestResult('division','Division G',cat),dp=automaticDivisionRepresentatives(div);
  return {cat,reps,first:contestPlacementName(div,dp[0])||'',backup:contestPlacementName(div,dp[1])||''};
 });
 const cols=areas.map((a,i)=>rows.some(r=>r.reps[i].length)?i:-1).filter(i=>i>=0),hasDiv=rows.some(r=>r.first||r.backup);
 const cards=`<div class="v728-events">${events.map(c=>{const set=!!c.date;return `<div class="v728-event b-${c===next?'gold':set?'accent':'grey'}"><div class="v728-label">${E(c.level==='Division'?'Division contest':'Area contest · '+(c.coverage||''))}</div><div class="v728-mid">${E(set?contestScheduleLabel(c):'Date to be announced')}</div><div class="v728-dim">${E([c.city,c.venue].filter(v=>v&&v!=='TBA').join(' · ')||'Venue to be announced')}</div>${c===next?'<div class="v728-state t-gold-text">Next up</div>':''}</div>`;}).join('')||'<div class="v728-dim">No contests scheduled yet.</div>'}</div>`;
 const results=cols.length||hasDiv
  ?table(`1.8fr ${cols.map(()=>'1.4fr').join(' ')} ${hasDiv?'1.8fr':''}`,['Category',...cols.map(i=>areas[i].code),...(hasDiv?['District representative']:[])],rows.map(r=>[name(r.cat),...cols.map(i=>`<div>${r.reps[i].map(E).join('<br>')||'<span class="v728-dim">Not yet</span>'}</div>`),...(hasDiv?[name(r.first||'Not yet',r.backup?`Backup: ${r.backup}`:'')]:[])]))
  :empty('No contest results yet','Area winners and District representatives appear here once they are recorded in Contest Update.')+`<div class="v728-cats">${CONTEST_CATEGORIES.map(c=>`<div class="v728-cat">${E(c)}</div>`).join('')}</div>`;
 return slide('Contest progression',next?`Next: ${next.level==='Division'?'Division contest':'Area contest '+next.coverage} on ${prettyDate(next.date)}`:'Contest dates are still being set',cards+results);
}

/* ---------- Area Director deck ---------- */
function areaDeck(u){
 const code=u.area,area=(db.areas||[]).find(a=>a.code===code)||{},director=area.director||u.name;
 const clubs=(db.clubs||[]).filter(c=>c.area===code),s=areaStats(code);
 const out=[cover('title','Toastmasters · District 87 · Division G',`Area ${code} Situation Report`,`${director} · Area Director · 2026–2027`,'Provided by Hello Division G!'),glance(code)];
 out.push(slide(`Area ${code} clubs`,`${s.goodStanding} of ${clubs.length} clubs in good standing; ${s.members} members against a July base of ${s.base}`,
  `<div class="v728-cclubs${clubs.length>4?' v728-3':''}">${clubs.map(c=>{const m=currentClubMemberCount(c),rp=renewalPerformance(c),rec=clubRecognition(c),tone=isSuspensionRisk(c)?'red':clubAnalytics(c).goodStanding?'green':'gold';return `<div class="v728-cclub b-${tone}"><div class="v728-mid">${E(c.name)}</div><div class="v728-state t-${tone}-text">${tone==='red'?'Suspension risk':tone==='green'?'Good standing':'Recovery'}</div><div class="v728-trio"><div><div class="v728-label">Members</div><div class="v728-big">${m}</div></div><div><div class="v728-label">Renewed Mar 27</div><div class="v728-big">${rp.secured}/${rp.base}</div></div><div><div class="v728-label">DCP goals</div><div class="v728-big">${rec.goals}/10</div></div></div>${bar(rp.rate,toneMar(rp.rate))}<div class="v728-dim">${E(rec.distinguished?`On track: ${rec.level}`:'Not yet at a club award level')}</div></div>`;}).join('')||empty('No clubs','No clubs are assigned to this Area.')}</div><div class="v728-note">${E(CLUB_RULE)}</div>`));
 out.push(slide('Membership and renewal',`${s.secured} of ${s.base} July members are renewed to March 2027 (${s.renewal}%)`,
  table('2.4fr 2fr 2fr 1fr',['Club','Paid to Mar 2027','Paid to Sep 2027','8+ paid'],clubs.map(c=>{const base=n(c.baseMembers);return [name(c.name),ratio(mar27SecuredCount(c),base),ratio(sep27SecuredCount(c),base,'accent'),`<div class="v728-strong">${aprilRenewalReadiness(c).ready?'✓ Yes':'Not yet'}</div>`];}),'v728-tall')
  +'<div class="v728-note">Early figures: most Sep 2027 renewals come nearer April, so low numbers now are normal.</div>'));
 const att=attentionRows(code),r1=clubs.filter(c=>clubVisitCompleted(c,1)).length,r2=clubs.filter(c=>clubVisitCompleted(c,2)).length;
 const yes=(v,t,f)=>`<div class="v728-strong t-${v?'green':'gold'}-text">${v?'✓ '+t:f}</div>`;
 out.push(slide('Readiness and actions',att.length?`${plural(att.length,'club')} ${att.length===1?'needs':'need'} follow-up; Round 1 visits ${r1}/${clubs.length}, Round 2 ${r2}/${clubs.length}`:`No urgent club issues; Round 1 visits ${r1}/${clubs.length}, Round 2 ${r2}/${clubs.length}`,
  table('2.2fr 1fr 1fr 1.2fr 2.6fr',['Club','Visit R1','Visit R2','Success Plan','Action'],clubs.map(c=>{const a=att.find(x=>x.name===c.name);return [name(c.name),yes(clubVisitCompleted(c,1),'Done','Pending'),yes(clubVisitCompleted(c,2),'Done','Pending'),yes(clubCspRecognitionStatus(c).state==='credited','Credited','Not credited'),a?name(KINDS.find(k=>k[0]===a.kind)[1],[a.fact,takeoverNote(c.name)].filter(Boolean).join(' · ')):takeoverNote(c.name)?name(takeoverNote(c.name)):'<div class="v728-dim">No urgent action</div>'];}),'v728-tall')));
 const recog=recognitionRows(code);
 const tli=roleScopedTlis(u).filter(t=>t.status!=='Completed'&&(!t.date||String(t.date)>=today())).sort((a,b)=>String(a.date||'9999').localeCompare(String(b.date||'9999')))[0];
 const contest=roleScopedContests(u).filter(c=>!c.date||String(c.date)>=today()).sort((a,b)=>String(a.date||'9999').localeCompare(String(b.date||'9999')))[0];
 const head=recog[0]?`Area ${code} is ${recognitionCurrentReadiness(recog[0])}% ready for ${TIER[recognitionNextTier(recog[0])]}`:`Area ${code} recognition`;
 const div=divisionRecognition();
 out.push(slide('Recognition and next steps',head,recognitionTable(recog)+`<div class="v728-events">${[['Next TLI',tli?tli.name:'No upcoming session',tli?`${tli.date?prettyDate(tli.date):'Date to be set'} · ${tliLocationLabel(tli)}`:'Nothing scheduled'],['Next contest',contest?(contest.title||contest.name||`${contest.level} contest`):'To be announced',contest?.date?prettyDate(contest.date):'Schedule still being finalised'],['Division G',`${div.paid}/${div.base} paid clubs`,'Division context']].map(([l,v,d])=>`<div class="v728-event b-accent"><div class="v728-label">${E(l)}</div><div class="v728-mid">${E(v)}</div><div class="v728-dim">${E(d)}</div></div>`).join('')}</div>`));
 out.push(distinguishedSlide(code),tliSlide(code),promo(),cover('thanks',`Area ${code} · Division G · District 87`,'Thank you',`${director} · Area Director`,'Area update provided by Hello Division G!'));
 return out;
}

/* ---------- screen ---------- */
function fit(){const p=el('presentation');if(p)p.style.setProperty('--v728k',String(Math.min(window.innerWidth/1280,window.innerHeight/720)));}
window.addEventListener('resize',fit);
window.buildSlides=function(){
 const u=activeDashboardUser(),deck=u.role==='area-director'?areaDeck(u):divisionDeck(u),s=stamps();
 el('slides').innerHTML=deck.map((d,i)=>`<div class="slide v728s v728-${d.kind}${i?'':' active'}"><div class="v728-canvas">${d.html}<div class="v728-footer">${d.kind==='page'?`<span>Dashboard updated ${E(s.updated)} · Membership snapshot ${E(s.snapshot)}</span>`:''}<span class="v728-page">${i+1} / ${deck.length}</span></div></div></div>`).join('');
 fit();
};
window.hdgOpenPromo=function(){
 openPresentation();
 const all=[...document.querySelectorAll('#slides .slide')],i=all.findIndex(x=>x.classList.contains('v728-promo'));
 if(i>=0){slideIndex=i;showSlide();}
};

/* ---------- PowerPoint: copy what is drawn, as editable shapes and text ---------- */
const rgb=v=>{const m=String(v).match(/rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?/);if(!m)return null;const a=m[4]==null?1:+m[4];return a<=0.02?null:{color:[m[1],m[2],m[3]].map(x=>Math.round(+x).toString(16).padStart(2,'0')).join('').toUpperCase(),transparency:Math.round((1-a)*100)};};
function draw(pptx,s,canvas){
 const o=canvas.getBoundingClientRect(),k=o.width/1280,inch=v=>v/k/96;
 const box=r=>({x:inch(r.left-o.left),y:inch(r.top-o.top),w:Math.max(.01,inch(r.width)),h:Math.max(.01,inch(r.height))});
 /* One pass in document order, so what covers something on screen also covers it in PowerPoint (the phone over the laptop). */
 const shape=node=>{
  const cs=getComputedStyle(node),r=node.getBoundingClientRect();
  if(!r.width||!r.height||cs.visibility==='hidden')return;
  if(node.tagName==='IMG'){if(node.src.startsWith('data:'))try{s.addImage({data:node.src,...box(r)});}catch(e){}return;}
  const fill=rgb(cs.backgroundColor),bw=parseFloat(cs.borderTopWidth)||0,line=bw&&cs.borderTopStyle!=='none'?rgb(cs.borderTopColor):null;
  const even=cs.borderTopColor===cs.borderLeftColor&&cs.borderTopWidth===cs.borderLeftWidth;
  if(fill||(line&&even)){
   const radius=parseFloat(cs.borderTopLeftRadius)||0,round=radius>0;
   s.addShape(round?pptx.ShapeType.roundRect:pptx.ShapeType.rect,{...box(r),...(round?{rectRadius:Math.min(inch(radius*k),box(r).h/2,box(r).w/2)}:{}),fill:fill||{color:'000000',transparency:100},line:line&&even?{...line,width:bw*.75}:{color:'000000',transparency:100}});
  }
  if(line&&!even)s.addShape(pptx.ShapeType.rect,{...box(r),h:inch(bw*k),fill:line,line:{color:'000000',transparency:100}});
  const lw=parseFloat(cs.borderLeftWidth)||0,left=lw>bw?rgb(cs.borderLeftColor):null; /* coloured side stripe */
  if(left)s.addShape(pptx.ShapeType.rect,{...box(r),w:inch(lw*k),fill:left,line:{color:'000000',transparency:100}});
 };
 const words=t=>{
  let text=t.textContent.replace(/\s+/g,' ').trim();if(!text)return;
  const parent=t.parentElement,cs=getComputedStyle(parent),range=document.createRange();range.selectNodeContents(t);
  const rects=[...range.getClientRects()].filter(r=>r.width);if(!rects.length)return;
  const lines=new Set(rects.map(r=>Math.round(r.top))).size,multi=lines>1;
  const r=multi?parent.getBoundingClientRect():rects[0];
  if(cs.textTransform==='uppercase')text=text.toUpperCase();
  const c=rgb(cs.color)||{color:'FFFFFF',transparency:0},align=multi&&['center','right'].includes(cs.textAlign)?cs.textAlign:'left';
  const b=box(r);
  s.addText(text,{x:b.x,y:b.y,w:b.w+(multi?.04:.18),h:b.h,margin:0,fontFace:'Montserrat',fontSize:Math.round(parseFloat(cs.fontSize)*.75*10)/10,bold:+cs.fontWeight>=600,color:c.color,transparency:c.transparency,align,valign:multi?'top':'middle',wrap:multi,fit:'none'});
 };
 const walker=document.createTreeWalker(canvas,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
 for(let n=walker.nextNode();n;n=walker.nextNode())n.nodeType===1?shape(n):words(n);
}
window.exportCanvaPptx=async function(){
 if(typeof PptxGenJS==='undefined'){alert('The embedded PowerPoint export engine is unavailable in this browser session. Reload the app and try again; your database is unaffected.');return;}
 const u=activeDashboardUser(),isArea=u.role==='area-director';
 const overlay=el('presentation'),wasOpen=overlay.classList.contains('active'),index=wasOpen?slideIndex:0;
 const pptx=new PptxGenJS();pptx.layout='LAYOUT_WIDE';pptx.theme={headFontFace:'Montserrat',bodyFontFace:'Montserrat',lang:'en-US'};
 pptx.author=u.name||'Hello Division G';pptx.title=isArea?`Area ${u.area} Situation Report`:'Division G Situation Report';pptx.company='Toastmasters International';
 try{
  buildSlides();overlay.classList.add('active','v728-exporting');fit();
  const all=[...document.querySelectorAll('#slides .slide')];
  const bg=rgb(getComputedStyle(overlay).getPropertyValue('--v728-bg-rgb').trim())||{color:'002A63'};
  all.forEach(slideEl=>{all.forEach(x=>x.classList.toggle('active',x===slideEl));const s=pptx.addSlide();s.background={color:bg.color};draw(pptx,s,slideEl.querySelector('.v728-canvas'));});
 }finally{
  overlay.classList.remove('v728-exporting');
  if(!wasOpen)overlay.classList.remove('active');
  slideIndex=index;showSlide();
 }
 const date=stamps().snapshot.replace(/\s+/g,'-');
 await pptx.writeFile({fileName:isArea?`Hello-Division-G-Area-${u.area}-${date}.pptx`:`Hello-Division-G-Council-Update-${date}.pptx`});
};
})();
