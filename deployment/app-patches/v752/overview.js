/* v752 Overview. Reads engine figures only; every number shown is one the app already records. Nothing is written
   to the database. The area filter and the open lists live on this page only. */
(function(){
'use strict';
if(window.__hdgV752)return;window.__hdgV752=true;
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MONTH=['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAY=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const CLOSED='hdgOvSummaryClosed';
let area='',trendBy='areas',allWatch=false,allPaid=false,query='';
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const day=s=>new Date(s+'T12:00:00');
const short=s=>`${day(s).getDate()} ${MON[day(s).getMonth()]}`;
const pc=(a,b)=>b?Math.round(a/b*100):0;
const sum=(list,f)=>list.reduce((s,c)=>s+f(c),0);
const baseOf=c=>+c.baseMembers||0;
const num=c=>String(c.number||'').replace(/^0+/,'');
const plural=(n,w,many)=>`${n} ${n===1?w:many||w+'s'}`;
const goodMin=()=>Math.max(1,+((db.settings||{}).goodStandingMin)||8);
const clubs=()=>(db.clubs||[]).filter(c=>!area||c.area===area);
const areas=()=>(db.areas||[]).filter(a=>!area||a.code===area);
const brand=c=>{let b=null;try{b=calendarClubBrand(c.number);}catch(_){}return b;};
const clubShort=c=>{const b=brand(c);return (b&&b.shortName)||String(c.name||'').replace(/\s*\btoastmasters( club)?\b/ig,'').trim()||String(c.name||'');};
const dot=c=>{const b=brand(c);return `<i class="ov-dot"${b&&b.known&&/^[0-9a-f]{6}$/i.test(b.fill)?` style="background:#${b.fill}"`:''}></i>`;};
const explain=label=>` data-explain="${label}"`;
const bar=(v,tone)=>`<i class="ov-bar ${tone?'st-'+tone:''}"><i style="width:${Math.min(100,Math.max(0,v))}%"></i></i>`;
const pill=(text,tone)=>`<span class="ov-pill ${tone?'st-'+tone:''}">${text}</span>`;
const head=(title,sub,right)=>`<header class="ov-head"><div><h3>${title}</h3>${sub?`<p>${sub}</p>`:''}</div>${right||''}</header>`;
const initials=s=>String(s||'?').trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();

/* attention list: the same clubs, order and one-line facts the app used before (the situation report reads these) */
function attention(list){
 const min=goodMin();
 const items=list.map(c=>({c,p:attentionProfile(c)})).filter(x=>x.p.priority>=30).sort((a,b)=>b.p.priority-a.p.priority);
 const fact=({c,p})=>{
  const m=currentClubMemberCount(c);
  if(p.kind==='risk')return String(p.reasons[0]||'Suspension risk').replace(/\s+in (the )?latest DCP snapshot/i,'').replace(/^(\d+) paid members?$/i,(x,n)=>n+' paid member'+(n==1?'':'s'));
  if(p.kind==='recovery')return `${m} of ${min} members · needs ${Math.max(0,min-m)}`;
  return `${p.renewal.rate}% of base renewed`;
 };
 return {items,fact};
}
window.__v728Attention=()=>{
 const all=db.clubs||[],min=goodMin(),risk=c=>isSuspensionRisk(c),rec=c=>suspensionAssessment(c).recoveryNeeded;
 const recov=all.filter(rec);
 const d={clubs:all,min,members:c=>currentClubMemberCount(c),good:all.filter(c=>clubAnalytics(c).goodStanding&&!risk(c)),recov,atRisk:all.filter(risk),
  gap:sum(recov,c=>Math.max(0,min-currentClubMemberCount(c))),tight:all.filter(c=>{const m=currentClubMemberCount(c);return m>=min&&m<=min+1;}).length};
 return {d,...attention(all)};
};
/* renewal figures (the More row and the situation report) */
function renewals(){
 const all=db.clubs||[];
 const rows=(db.areas||[]).map(a=>{const l=all.filter(c=>c.area===a.code);return {code:a.code,base:sum(l,baseOf),mar:sum(l,mar27SecuredCount),sep:sum(l,sep27SecuredCount),ready:l.filter(c=>aprilRenewalReadiness(c).ready).length,n:l.length};});
 const list=all.map(c=>({c,r:renewalPerformance(c)})).sort((a,b)=>b.r.sepSecured-a.r.sepSecured||b.r.sepRate-a.r.sepRate);
 return {areas:rows,list,total:divisionRecognition().base,paid:all.filter(currentPaidClub).length,ready:all.filter(c=>aprilRenewalReadiness(c).ready).length,base:sum(all,baseOf),sep:sum(all,sep27SecuredCount)};
}
window.__v728Renewal=renewals;

/* member status by the owner's renewal colours: paid before the paid-through month, due in that month and the next,
   lapsed after it; members who did not renew after Sep 2026 are lapsed */
function memberStatus(){
 const nos=new Set(clubs().map(num)),names=new Set(clubs().map(c=>String(c.name||'').toLowerCase()));
 const inScope=m=>!area||nos.has(String(m.clubNumber||'').replace(/^0+/,''))||(!m.clubNumber&&names.has(String(m.clubName||'').toLowerCase()));
 const now=new Date(),month=now.getFullYear()*12+now.getMonth();
 const out={paid:0,due:0,lapsed:0};
 const active=activeMembers();
 active.filter(inScope).forEach(m=>{
  const r=String(m.renewThrough||'').match(/^(\d{4})-(\d{2})/),through=r?+r[1]*12+(+r[2]-1):null;
  if(through===null||month<through)out.paid++;else if(month<=through+1)out.due++;else out.lapsed++;
 });
 out.lapsed+=(db.memberRecords||[]).filter(m=>m.lapsedAfterSep2026&&!active.includes(m)&&inScope(m)).length;
 return out;
}

function figures(){
 const list=clubs(),snap=tiMembershipPaymentsSnapshot(),ti=(list.length&&(area?snap.areas&&snap.areas[area]:snap.division))||null;
 const officers=(db.officerRecords||[]).filter(o=>!officerIsPast(o)&&list.some(c=>num(c)===String(o.clubNumber||'').replace(/^0+/,'')));
 const dl=hdgDeadlines(),today=iso(new Date()),round=today>=dl.visitR2Start?2:1;
 const risk=list.filter(c=>isSuspensionRisk(c));
 return {
  list,ti,officers,dl,today,round,risk,
  members:sum(list,currentClubMemberCount),base:sum(list,baseOf),renewed:sum(list,mar27SecuredCount),
  good:list.filter(c=>clubAnalytics(c).goodStanding&&!isSuspensionRisk(c)).length,
  gap:sum(list.filter(c=>suspensionAssessment(c).recoveryNeeded),c=>Math.max(0,goodMin()-currentClubMemberCount(c))),
  trained:sum(list,c=>officerAttendanceV617(c.number).trained),
  trainingKnown:officers.some(o=>tliOfficerRoundCredit(o,'tli1')!==null||tliOfficerRoundCredit(o,'tli2')!==null),
  goals:list.length?sum(list,hdgDcpGoals)/list.length:0,
  goalsKnown:list.some(c=>hdgDcpFacts(c)||+c.dcpGoals>0),
  dcpDate:list.map(c=>(hdgDcpFacts(c)||{}).date).filter(Boolean).sort().pop()||'',
  visited:list.filter(c=>clubVisitCompleted(c,round)).length
 };
}

function hero(f){
 const now=new Date(),end=new Date(f.dl.yearEnd+'T23:59:59'),start=new Date(end.getFullYear()-1,6,1);
 const week=Math.min(52,Math.max(1,Math.floor((now-start)/6048e5)+1));
 $('ovDate').textContent=`${DAY[now.getDay()]} ${now.getDate()} ${MONTH[now.getMonth()]} ${now.getFullYear()} · term week ${week} of 52`;
 const u=activeDashboardUser()||{},first=String(u.shortName||u.name||'').trim().split(/\s+/)[0]||'';
 const h=now.getHours();
 $('ovHello').textContent=`Good ${h<12?'morning':h<18?'afternoon':'evening'}${first&&first!=='Member'?', '+first:''}`;
 const need=attention(f.list).items.length,who=area?`Area ${area}`:`Division ${(db.settings||{}).divisionCode||'G'}`;
 $('ovLead').textContent=f.list.length?`${who} has renewed ${pc(f.renewed,f.base)}% of its July members. ${need?plural(need,'club')+' to watch.':'No club needs urgent attention.'}`:'No club records yet.';
 const items=[[f.list.length,f.list.length===1?'club':'clubs'],[f.members,'active members']];
 if(!area)items.push([(db.areas||[]).length,'areas']);
 items.push([need,'to watch','warn']);
 $('ovNums').innerHTML=items.map(([v,l,t])=>`<div class="${t&&v?'st-'+t:''}"><dt>${l}</dt><dd>${v}</dd></div>`).join('');
}

/* rule-based sentences, weakest part first */
function summary(f){
 const host=$('ovSummary');
 let closed='';try{closed=localStorage.getItem(CLOSED)||'';}catch(_){}
 if(closed===f.today||!f.list.length){host.innerHTML='';return;}
 const text={
  membership:()=>`${f.renewed} of ${f.base} July members have renewed to March; renewals are due ${short(f.dl.renewal)}.`,
  strength:()=>{const n=f.list.filter(c=>{const m=currentClubMemberCount(c);return m>=20||m-baseOf(c)>=5;}).length;return `Only ${n} of ${f.list.length} clubs have 20 members or have grown by 5 since July.`;},
  goals:()=>`Clubs average ${f.goals.toFixed(1)} of 10 goals, behind the pace for this point in the term.`,
  training:p=>`Officer training is behind: ${p.detail}.`,
  visits:p=>`Area Director visits are behind: ${p.detail}.`
 };
 let parts=window.hdgHealth?window.hdgHealth.compute(area).parts.filter(p=>!p.missing).sort((a,b)=>a.score-b.score):
  [{key:'membership',score:pc(f.renewed,f.base)}];
 const weak=parts.filter(p=>p.score<90).slice(0,2);
 const lines=weak.map(p=>text[p.key](p));
 if(!lines.length)lines.push(`${f.good} of ${f.list.length} clubs are in good standing and renewals are on track.`);
 host.innerHTML=`<div class="ov-note"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4l1.8 5.2L18 11l-5.2 1.8L11 18l-1.8-5.2L4 11l5.2-1.8z"/><path d="M18 3v4M20 5h-4M19 17v3M20.5 18.5h-3"/></svg><div><h3>${area?`Area ${area}`:'Division'} summary</h3><p>${esc(lines.join(' '))}</p></div><button type="button" id="ovNoteClose" class="ds-btn ds-s ds-quiet ds-ico" aria-label="Close for today"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div>`;
}

function kpis(f){
 const icon={members:'<circle cx="9" cy="8" r="3.2"/><path d="M3 19c0-3.3 2.7-5 6-5s6 1.700 6 5"/><path d="M16 5.5a3 3 0 0 1 0 5.800M18 14.500c2 .7 3 2.200 3 4.500"/>',
  renew:'<path d="M4 12a8 8 0 0 1 13.700-5.600L20 8.700"/><path d="M20 4v4.700h-4.700M20 12a8 8 0 0 1-13.700 5.600L4 15.300"/><path d="M4 20v-4.700h4.700"/>',
  club:'<path d="M5 20V5h9v15M14 10h5v10M3 20h18"/><path d="M8 9h3M8 13h3"/>',
  add:'<circle cx="10" cy="8" r="3.2"/><path d="M4 19c0-3.3 2.700-5 6-5 1.500 0 2.800.3 3.800 1"/><path d="M18 13v6M15 16h6"/>',
  cap:'<path d="M2.500 9.500L12 5l9.500 4.500L12 14z"/><path d="M6.500 11.500V16c3.500 2.500 7.500 2.500 11 0v-4.500"/>',
  target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.500"/>',
  visit:'<path d="M8 4h8v3H8z"/><path d="M8 5.500H6V20h12V5.500h-2"/><path d="M9 13l2 2 4-4"/>',
  money:'<path d="M5 20V11M11 20V5M17 20v-7M3 20h18"/>'};
 const diff=f.members-f.base,cells=[];
 const cell=(ic,label,value,total,note,open)=>cells.push(`<${open?'button type="button"':'div'} class="ov-kpi"${open?explain(open):''}><span class="ov-kl"><i class="ov-tile"><svg viewBox="0 0 24 24" aria-hidden="true">${icon[ic]}</svg></i>${label}</span><span class="ov-kv"><b>${value}</b>${total!=null?`<em>/ ${total}</em>`:''}</span><span class="ov-kn">${note}</span></${open?'button':'div'}>`);
 cell('members','Active members',f.members,f.base,f.base&&diff?`${pill(`${diff>0?'▲':'▼'} ${Math.abs(diff)}`,diff>0?'good':'bad')} from July`:pill('Same as July'),'Active memberships');
 cell('renew','Renewal rate',pc(f.renewed,f.base)+'%',null,pill(`${f.renewed} renewed to March`),'Renewed until Mar 2027');
 cell('club','Clubs in good standing',f.good,f.list.length,f.risk.length?pill(`${f.risk.length} at suspension risk`,'bad'):f.gap?pill(`${plural(f.gap,'member')} short`,'warn'):pill(`At least ${goodMin()} members`),f.risk.length?'Suspension risk':'Good standing');
 if(f.ti&&f.ti.new!=null)cell('add','New members this term',f.ti.new,null,pill('TI dashboard'),'TI payments YTD');
 if(f.trainingKnown)cell('cap','Officers trained',f.trained,f.officers.length,f.today<=f.dl.tliEnd?pill(`TLI closes ${short(f.dl.tliEnd)}`):pill('This term'),'');
 if(f.goalsKnown)cell('target','Club goals met (avg)',f.goals.toFixed(1),10,f.dcpDate?pill(`DCP ${short(String(f.dcpDate).slice(0,10))}`):pill('DCP'),'');
 if(f.list.length)cell('visit',`AD visits · round ${f.round}`,f.visited,f.list.length,pill(f.round===2?`Due ${short(f.dl.visitR2)}`:f.today>f.dl.visitR1?`Round 2 opens ${short(f.dl.visitR2Start)}`:`Due ${short(f.dl.visitR1)}`),'');
 if(f.ti&&f.ti.total!=null)cell('money','TI payments this year',f.ti.total,null,pill(`${f.ti.renewalTotal} renewals · ${f.ti.new} new`),'TI payments YTD');
 $('ovKpis').innerHTML=cells.join('');
 $('ovKpis').style.setProperty('--n',String(cells.length));
}

function trend(){
 const by=trendBy;
 const rows=by==='areas'?areas().map(a=>{const l=(db.clubs||[]).filter(c=>c.area===a.code);return {label:a.code,now:sum(l,currentClubMemberCount),base:sum(l,baseOf)};})
  :clubs().map(c=>({label:clubShort(c),now:currentClubMemberCount(c),base:baseOf(c),no:num(c)})).sort((a,b)=>b.now-a.now);
 const max=Math.max(8,...rows.flatMap(r=>[r.now,r.base]))*1.12;
 const seg=`<div class="ds-seg ds-grey" role="group" aria-label="Group by">${[['areas','Areas'],['clubs','Clubs']].map(([k,l])=>`<button type="button" data-trend="${k}" aria-pressed="${by===k}">${l}</button>`).join('')}</div>`;
 const change=r=>{const d=r.now-r.base;return `<em class="${d<0?'st-bad':d>0?'st-good':''}">${d>0?'▲ '+d:d<0?'▼ '+(-d):'±0'}</em>`;};
 const body=!rows.length?'<p class="ov-empty">No membership records yet.</p>':by==='areas'
  ?`<div class="ov-cols">${rows.map(r=>`<div class="ov-col" title="${r.label}: ${r.now} now, ${r.base} on 1 July"><div class="ov-track"><i class="ov-fill" style="height:${r.now/max*100}%"></i><i class="ov-mark" style="bottom:${r.base/max*100}%"></i><span class="ov-bubble" style="bottom:calc(${Math.max(r.now,r.base)/max*100}% + 6px)">${r.now} ${change(r)}</span></div><b>${esc(r.label)}</b></div>`).join('')}</div>`
  :`<ul class="ov-hbars">${rows.map(r=>`<li><button type="button" data-club="${esc(r.no)}"><span>${esc(r.label)}</span><i class="ov-track"><i class="ov-fill" style="width:${r.now/max*100}%"></i><i class="ov-mark" style="left:${r.base/max*100}%"></i></i><b>${r.now} ${change(r)}</b></button></li>`).join('')}</ul>`;
 $('ovTrend').innerHTML=head('Membership','Members now against 1 July',`<span class="ov-key"><i></i>1 July base</span>${seg}`)+body;
}

function goals(f){
 if(!f.list.length){$('ovGoals').innerHTML=head('Term goals')+'<p class="ov-empty">No clubs yet.</p>';return;}
 const rows=[];
 const ring=(value,tone,title,line)=>rows.push(`<li class="st-${tone}"><span class="ov-ring" style="--v:${Math.min(100,value)}"><b>${value}%</b></span><div><strong>${title}</strong><small>${line}</small>${bar(value,tone)}</div></li>`);
 const renew=pc(f.renewed,f.base);
 ring(renew,renew>=75?'good':renew>=50?'soon':'bad','Renewals',`${f.renewed} of ${f.base} renewed to March; April round next`);
 if(f.goalsKnown){const pace=window.hdgHealth&&window.hdgHealth.compute(area).parts.find(p=>p.key==='goals');const score=pace&&!pace.missing?pace.score:pc(f.goals,10);
  ring(Math.round(f.goals*10),score>=100?'good':score>=75?'soon':'bad','Club goals',`${f.goals.toFixed(1)} of 10 a club; all 10 are due by 30 June`);}
 if(f.trainingKnown&&f.officers.length){const v=pc(f.trained,f.officers.length);ring(v,v>=57?'good':v>=29?'soon':'bad','Officers trained',`${f.trained} of ${f.officers.length} officer roles; TLI closes ${short(f.dl.tliEnd)}`);}
 const visit=pc(f.visited,f.list.length);
 ring(visit,visit>=100?'good':f.round===2||f.today<=f.dl.visitR1?'soon':'bad',`AD visits, round ${f.round}`,`${f.visited} of ${f.list.length} clubs; due ${short(f.round===2?f.dl.visitR2:f.dl.visitR1)}`);
 $('ovGoals').innerHTML=head('Term goals')+`<ul class="ov-goals">${rows.join('')}</ul>`;
}

const STATUS={risk:['At risk','bad'],recovery:['Recovery','warn'],renewal:['Renewals','warn'],stable:['On track','good']};
function watch(){
 const list=clubs(),{items,fact}=attention(list);
 const q=query.trim().toLowerCase();
 let rows=items;
 if(q){const found=list.filter(c=>`${c.name} ${clubShort(c)} ${c.city||''} ${c.number}`.toLowerCase().includes(q));
  rows=found.map(c=>items.find(x=>x.c===c)||{c,p:{kind:'stable',renewal:renewalPerformance(c)}});}
 const shown=q||allWatch?rows:rows.slice(0,5);
 const html=shown.map(x=>{
  const c=x.c,r=renewalPerformance(c),v=Math.min(100,r.rate),st=STATUS[x.p.kind]||STATUS.stable,lit=Math.round(v/100*12);
  const tone=v>=75?'good':v>=50?'soon':'bad';
  return `<li><span class="ov-club" title="${esc(c.name)}">${dot(c)}<b>${esc(clubShort(c))}</b></span><span class="ov-area">${esc(c.area||'')}</span><span>${pill(st[0],st[1])}</span>
  <span class="ov-meter st-${tone}" data-label="Renewed"><i aria-hidden="true">${Array.from({length:12},(_,i)=>`<i class="${i<lit?'on':''}"></i>`).join('')}</i>${r.secured} / ${r.base}</span>
  <span data-label="Goals">${hdgDcpGoals(c)} / 10</span><span>${pill(esc(x.p.kind==='stable'?'Stable':fact(x).replace(' of base renewed',' renewed')))}</span>
  <button type="button" class="ds-btn ds-s ds-ico" data-club="${esc(c.number)}" aria-label="Open ${esc(c.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 7 7 17M8 7h9v9"/></svg></button></li>`;}).join('');
 $('ovWatchBody').innerHTML=(shown.length?`<ul class="ov-watch"><li class="ov-th" aria-hidden="true"><span>Club</span><span>Area</span><span>Status</span><span>Renewed</span><span>Goals</span><span>Signal</span><span></span></li>${html}</ul>`
  :`<p class="ov-empty">${q?'No club matches.':list.length?'No urgent club issues right now.':'No clubs yet.'}</p>`)
  +(!q&&items.length>5?`<button type="button" class="ov-link" data-more="watch">${allWatch?'Show fewer':'Show all '+items.length}</button>`:'');
}

function status(){
 const s=memberStatus(),total=s.paid+s.due+s.lapsed;
 const parts=[['Paid',s.paid,'good'],['Due now',s.due,'soon'],['Lapsed',s.lapsed,'bad']];
 let at=0;
 const ring=total?parts.map(([,n,t])=>{const from=at;at+=n/total*100;return n?`var(--ds-${t}) ${from}% ${at}%`:'';}).filter(Boolean).join(','):'var(--ds-neutral-mark) 0 100%';
 const rows=areas().map(a=>({code:a.code,v:areaStats(a.code).renewal}));
 const worst=Math.min(...rows.map(r=>r.v));
 $('ovStatus').innerHTML=head('Member status')+(total?`<div class="ov-status"><span class="ov-donut" style="background:conic-gradient(${ring})"><span><b>${total}</b><small>records</small></span></span>
  <ul>${parts.map(([l,n,t])=>`<li class="st-${t}"><span><i></i>${l}</span><b>${n}</b>${bar(pc(n,total),t)}</li>`).join('')}</ul></div>
  <p class="ov-sub">By area · renewed against July base</p><dl class="ov-nums ov-byarea">${rows.map(r=>`<div class="${r.v===worst&&r.v<100&&rows.length>1?'st-bad':''}"><dt>${esc(r.code)}</dt><dd>${r.v}%</dd></div>`).join('')}</dl>`:'<p class="ov-empty">No member records yet.</p>');
}

/* Area goals: today's Distinguished Area rules (areaRecognition). Good standing is shown beside them, as before,
   and does not count towards the percentage. The level chips pick which of today's three levels is measured. */
const TIERS=[['d','Distinguished'],['s','Select'],['p',"President's"]];
let tier='d',explainGoals=false;
const elapsedPct=()=>{const end=new Date(hdgDeadlines().yearEnd+'T23:59:59'),start=new Date(end.getFullYear()-1,6,1);return Math.min(100,Math.max(0,(Date.now()-start)/(end-start)*100));};
const blocks=(n,done,close,need)=>Array.from({length:n},(_,i)=>`<i class="${i<done?'ok':i<done+close?'part':i<need?'need':''}"></i>`).join('');
const ICON=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const MET='<svg class="ag-met" viewBox="0 0 24 24" role="img" aria-label="Met"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>';
const goal=(label,big,marks,note,warn)=>`<div class="ag-goal" data-label="${label}"><span class="ag-sr">${label}:</span><div class="ag-big">${big}</div><div class="ag-ticks" aria-hidden="true">${marks}</div>${note?`<p${warn?' class="ag-warn"':''}>${note}</p>`:''}</div>`;
function areaRow(a,row,today,dl){
 const list=(db.clubs||[]).filter(c=>c.area===a.code),d=row.data,t=recognitionTarget(row,tier);
 const met=recognitionTierMet(d,tier,false),lock=met?'':recognitionRosterLimit(row,tier),v=recognitionCurrentReadiness(row,tier);
 const st=met?['Done','good']:lock?['Out of reach','bad']:['In progress','warn'];
 const min=goodMin(),below=list.filter(c=>currentClubMemberCount(c)<min).length;
 const good=list.filter(c=>clubAnalytics(c).goodStanding&&!isSuspensionRisk(c)).length;
 const atRisk=list.filter(c=>currentClubMemberCount(c)>=min&&isSuspensionRisk(c)).length;
 const open=list.filter(c=>!clubOfficialRecognition(c)&&clubCspRecognitionStatus(c).state!=='missed').map(c=>hdgDcpGoals(c));
 const close=open.filter(g=>g>=4).length,best=open.length?Math.max(...open):0;
 const paidShort=Math.max(0,t.paidTarget-d.paid),distShort=Math.max(0,t.distTarget-d.dist),unpaid=list.filter(c=>!currentPaidClub(c)).length;
 const r1=Math.max(0,t.visitTarget-d.round1Count),r2=Math.max(0,t.visitTarget-d.round2Count),n=Math.max(list.length,d.base);
 const big=(value,unit,done)=>`<b>${value}</b><em>${unit}</em>${done?MET:''}`;
 const cells=goal('Paid clubs',big(d.paid,`/ ${t.paidTarget}`,!paidShort),blocks(Math.max(n,t.paidTarget,d.paid),d.paid,0,t.paidTarget),
    paidShort?(unpaid?`${plural(unpaid,'club')} unpaid`:`${plural(paidShort,'more paid club')} needed`):'',true)
  +goal('Distinguished clubs',big(d.dist,`/ ${t.distTarget} needed`,!distShort),blocks(Math.max(n,t.distTarget,d.dist),d.dist,close,t.distTarget),
    distShort&&open.length?(close?`${plural(close,'club')} at 4+ goals`:`best club at ${plural(best,'goal')}`):'')
  +goal('AD visits',`<b>${d.round1Count}</b><em>R1</em><em>·</em><b>${d.round2Count}</b><em>R2</em>${r1||r2?'':MET}`,
    blocks(n,d.round1Count,0,t.visitTarget)+'<i class="gap"></i>'+blocks(n,d.round2Count,0,t.visitTarget),
    r1?`R1 needs ${r1} ${today>dl.visitR1?'more':'by '+short(dl.visitR1)}`:r2?`R2 needs ${r2} by ${short(dl.visitR2)}`:'',r1&&today>dl.visitR1)
  +goal('Good standing',big(good,`/ ${list.length}`,list.length&&good===list.length),blocks(list.length,good,0,list.length),
    below?`${plural(below,'club')} below ${min}`:atRisk?`${plural(atRisk,'club')} at suspension risk`:'',true);
 const next=met?'All goals met':lock?lock.replace(/^Current roster: /,'').replace(/\.$/,'').replace(/^a/,'A')
  :paidShort?(unpaid?`Get ${plural(Math.min(paidShort,unpaid),'club')} paid`:`${plural(paidShort,'more paid club')} to find`)
  :r1?`${plural(r1,'Round 1 visit')} to go`:distShort?`${plural(distShort,'club')} to Distinguished`:`${plural(r2,'Round 2 visit')} by ${short(dl.visitR2)}`;
 const tone=met?'good':v<elapsedPct()-10?'behind':'pace';
 const region=a.region||[...new Set(list.map(c=>c.island).filter(Boolean))].join(' · ');
 const i=(db.areas||[]).indexOf(a);
 return `<li><div class="ag-row" role="button" tabindex="0" data-area-open="${esc(a.code)}" style="--a:var(--ag-a${i%4+1})">
  <div class="ag-who"><span class="ag-badge">${esc(a.code)}</span><div><strong>${esc(a.director||'Director not set')}</strong><small>${esc([plural(list.length,'club'),region].filter(Boolean).join(' · '))}</small></div></div>
  ${cells}
  <div class="ag-end"><div>${pill(st[0],st[1])}<p class="ag-next">${ICON('<path d="M5 12h14M13 6l6 6-6 6"/>')}<span>${esc(next)}</span></p></div>
   <span class="ag-ring ag-${tone}"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15"/>${v?`<circle class="v" cx="18" cy="18" r="15" stroke-dasharray="${(v*.9425).toFixed(1)} 94.25" transform="rotate(-90 18 18)"/>`:''}</svg><b>${v}%</b></span></div>
  <span class="ag-sr">Open ${esc(a.code)} clubs</span></div></li>`;
}
function areaGoals(){
 const {rows}=recognitionUnifiedRows(),now=new Date(),today=iso(now),dl=hdgDeadlines(),year=+dl.yearEnd.slice(0,4);
 const out=areas().map(a=>{const row=rows.find(r=>r.entity===`Area ${a.code}`);return row?areaRow(a,row,today,dl):'';}).join('');
 const dcp=clubs().map(c=>(hdgDcpFacts(c)||{}).date).filter(Boolean).sort().pop();
 const why=`Paid clubs: October dues paid. Distinguished: clubs listed as Distinguished or higher. AD visits: 75% of clubs, each round. The ring averages these and is yellow when more than 10 points behind the year. Good standing (${goodMin()}+ members) is not counted.`;
 const seg=`<div class="ds-seg" role="group" aria-label="Level measured">${TIERS.map(([k,l])=>`<button type="button" data-tier="${k}" aria-pressed="${tier===k}">${l}</button>`).join('')}</div>`;
 const info=`<button type="button" class="ds-btn ds-m ds-quiet ds-ico" data-why aria-expanded="${explainGoals}" aria-label="${esc(why)}">${ICON('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>')}</button>`;
 const legend=[['Area',''],['Paid clubs','<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>'],['Distinguished clubs','<circle cx="12" cy="9" r="6"/><path d="m9 14-2 7 5-3 5 3-2-7"/>'],['AD visits','<path d="M12 21s-6-5.500-6-11a6 6 0 0 1 12 0c0 5.500-6 11-6 11z"/><path d="m9.500 10 2 2 3.500-4"/>'],['Good standing','<path d="M12 3l8 3v5c0 5-3.500 8.500-8 10-4.500-1.500-8-5-8-10V6z"/><path d="m8.500 12 2.500 2.500 4.500-5"/>'],['Progress','']];
 $('ovAreas').innerHTML=head('Area goals',`${TIERS.find(t=>t[0]===tier)[1]} Area · ${year-1}–${String(year).slice(2)} · as of ${short(today)}`,`<div class="ag-tools">${seg}${info}</div>`)
  +(explainGoals?`<p class="ag-why">${esc(why)}</p>`:'')
  +(out?`<div class="ag-legend" aria-hidden="true">${legend.map(([l,d])=>`<span>${d?ICON(d):''}${l}</span>`).join('')}</div><ul class="ag-list">${out}</ul>
  <footer class="ag-foot"><span><i class="ok"></i>done <i class="part"></i>close <i class="need"></i>still needed · tap an area to see its clubs</span><span>Source: ${dcp?`DCP report ${short(String(dcp).slice(0,10))} · `:''}visit reports</span></footer>`:'<p class="ov-empty">No areas yet.</p>');
}
/* an area row opens Clubs with the same area filter the Clubs page chips use */
function openArea(code){
 db.ui.activeAreaFilter=code;const select=$('clubFilterArea');if(select)select.value=code;
 go('clubs');try{window.render&&window.render();}catch(e){console.error('Overview area',e&&e.message);}
}

function events(){
 const now=new Date(),today=iso(now),out=[];
 for(let k=0;k<2;k++){const d=new Date(now.getFullYear(),now.getMonth()+k,1);
  (communityCalendarEventsForMonth(d.getFullYear(),d.getMonth())||[]).forEach(e=>{const date=iso(new Date(d.getFullYear(),d.getMonth(),e.day));
   if(date>=today&&(!area||String(e.area||'').includes(area)))out.push({...e,date});});}
 const t=e=>{const m=String(e.time||'').match(/(\d+):(\d+)\s*(AM|PM)?/i);if(!m)return 0;let h=+m[1]%12;if(!m[3])h=+m[1];else if(/pm/i.test(m[3]))h+=12;return h*60+ +m[2];};
 return out.sort((a,b)=>a.date.localeCompare(b.date)||t(a)-t(b));
}
function week(){
 const all=events(),end=iso(new Date(Date.now()+7*864e5)),soon=all.filter(e=>e.date<end);
 const shown=(soon.length?soon:all).slice(0,4);
 const rows=shown.map(e=>`<li><span class="ov-date-box"><small>${DAY[day(e.date).getDay()].slice(0,3)}</small><b>${day(e.date).getDate()}</b></span><div><strong>${esc(e.title||e.kind)}</strong><small>${esc([e.time?`${e.time} ${e.timezone||''}`.trim():'',e.mode,soon.length?'':MON[day(e.date).getMonth()]].filter(Boolean).join(' · '))}</small></div></li>`).join('');
 $('ovWeek').innerHTML=head('This week',soon.length?(soon.length>4?`${soon.length} events in the next 7 days`:''):'Nothing in the next 7 days. Next up:',`<button type="button" class="ds-btn ds-m ds-ico" data-go="community" aria-label="Open calendar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 7 7 17M8 7h9v9"/></svg></button>`)
  +(rows?`<ul class="ov-list">${rows}</ul>`:'<p class="ov-empty">No events on the calendar.</p>');
}
function visits(f){
 const rows=areas().map(a=>{const l=(db.clubs||[]).filter(c=>c.area===a.code),done=l.filter(c=>clubVisitCompleted(c,f.round)).length;return {a,done,n:l.length};});
 const worst=Math.min(...rows.map(r=>pc(r.done,r.n))),late=f.today>(f.round===2?f.dl.visitR2:f.dl.visitR1);
 $('ovVisits').innerHTML=head('Area Director visits','',`<span class="ov-dim">Round ${f.round}</span>`)+(rows.length?`<ul class="ov-list">${rows.map(r=>{const bad=late&&pc(r.done,r.n)===worst&&worst<100;
  return `<li class="ov-visit"><span class="ov-who"><i>${esc(initials(r.a.director))}</i>${esc(r.a.code)}</span><b class="${bad?'st-bad':''}">${r.done} / ${r.n}</b>${bar(pc(r.done,r.n),bad?'bad':'')}</li>`;}).join('')}</ul>`:'<p class="ov-empty">No areas yet.</p>');
}
function next(f){
 const d=f.dl,from=f.today;
 let items=[];
 try{items=(window.hdgKeyDates?window.hdgKeyDates().items:[]).slice();}catch(_){}
 items.push({date:d.visitR2Start,title:'Round 2 visits open',who:'Area Directors',type:'deadline'});
 items=items.filter(x=>x.date>from).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,4);
 const wait=s=>{const n=Math.round((day(s)-day(from))/864e5);return n<14?plural(n,'day'):n<70?plural(Math.round(n/7),'week'):plural(Math.round(n/30),'month');};
 $('ovNext').innerHTML=head('Coming up')+(items.length?`<ul class="ov-list">${items.map(x=>`<li><span class="ov-tile"><svg viewBox="0 0 24 24" aria-hidden="true">${x.type==='contest'?'<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8"/>':x.type==='training'?'<path d="M2.500 9.500L12 5l9.500 4.500L12 14z"/><path d="M6.500 11.500V16c3.500 2.500 7.500 2.500 11 0v-4.500"/>':'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>'}</svg></span><div><strong>${esc(x.title)}</strong><small>${esc([short(x.date),x.who].filter(Boolean).join(' · '))}</small></div>${pill(wait(x.date))}</li>`).join('')}</ul>`:'<p class="ov-empty">Nothing scheduled.</p>');
}

/* the closed More row: what the mockup has no place for */
function more(){
 const host=$('ovMoreBody');if(!$('ovMore').open){host.textContent='';return;}
 const f=renewals();
 const chip=(k,v)=>`<span class="ov-pill">${k}: <b>${v}</b></span>`;
 const areaRows=f.areas.filter(a=>!area||a.code===area).map(a=>`<tr><th scope="row">${esc(a.code)}</th><td>${a.mar}/${a.base} · ${pc(a.mar,a.base)}%</td><td>${a.sep}/${a.base} · ${pc(a.sep,a.base)}%</td><td>${a.ready}/${a.n}</td></tr>`).join('');
 const list=f.list.filter(x=>!area||x.c.area===area),shown=allPaid?list:list.slice(0,5);
 const paid=shown.map(({c,r})=>{const a=r.april,label=a.reported?'April paid':a.ready?'8+ renewed':a.close?'Close to 8':`${a.secured} of 8`;
  return `<li><button type="button" data-club="${esc(c.number)}">${dot(c)}<span><b>${esc(c.name)}</b><small>${esc(c.area||'')} · ${r.sepSecured} of ${r.base} members paid</small></span>${pill(label,a.ready?'good':a.close?'warn':'')}</button></li>`;}).join('');
 const {tierDefs,rows}=recognitionUnifiedRows();
 const rec=rows.filter(r=>!area||r.isDivision||r.entity===`Area ${area}`).map(r=>{
  const tiers=tierDefs.map(t=>{const met=recognitionTierMet(r.data,t.key,r.isDivision),lock=!met&&recognitionRosterLimit(r,t.key),g=recognitionTarget(r,t.key);
   return `<td data-label="${t.name}">${pill(met?'Achieved':lock?'Out of reach':recognitionCurrentReadiness(r,t.key)+'% ready',met?'good':lock?'':'warn')}<small>${esc(lock||`${r.data.paid}/${g.paidTarget} paid · ${r.data.dist}/${g.distTarget} Distinguished${r.isDivision?'':` · visits ${r.data.round1Count} and ${r.data.round2Count} (${g.visitTarget} needed)`}`)}</small></td>`;}).join('');
  return `<tr><th scope="row">${esc(r.entity.replace(/^Area /,''))}</th>${tiers}</tr>`;}).join('');
 host.innerHTML=`<h3>Renewals paid ahead</h3><p class="ov-chips">${chip('Paid in October',`${f.paid}/${f.total} clubs`)}${chip('Paid to Sep 2027',`${f.sep} of ${f.base} (${pc(f.sep,f.base)}%)`)}${chip('Clubs with 8+ paid to Sep 2027',`${f.ready}/${f.total}`)}</p>
  <div class="ov-scroll"><table><thead><tr><th>Area</th><th>Paid to Mar 2027</th><th>Paid to Sep 2027</th><th>Clubs at 8+</th></tr></thead><tbody>${areaRows}</tbody></table></div>
  <p class="ov-sub">Most Sep 2027 renewals come nearer April, so low numbers now are normal.</p>
  <ul class="ov-paid">${paid}</ul>${list.length>5?`<button type="button" class="ov-link" data-more="paid">${allPaid?'Show fewer':'Show all '+list.length}</button>`:''}
  <h3>Recognition progress</h3><div class="ov-scroll"><table class="ov-rec"><thead><tr><th></th>${tierDefs.map(t=>`<th>${t.name}</th>`).join('')}</tr></thead><tbody>${rec}</tbody></table></div>`;
}

function controls(){
 const seg=$('ovAreaSeg');
 const codes=[['','All areas']].concat((db.areas||[]).map(a=>[a.code,a.code]));
 if(area&&!codes.some(c=>c[0]===area))area='';
 seg.innerHTML=codes.map(([k,l])=>`<button type="button" data-area="${esc(k)}" aria-pressed="${area===k}">${esc(l)}</button>`).join('');
 $('ovReport').hidden=typeof hdgStartDeck!=='function'||!(db.clubs||[]).length;
}

function render(){
 if(typeof db==='undefined'||!db||!$('ovKpis'))return;
 const part=(name,fn)=>{try{fn();}catch(e){console.error('Overview '+name,e&&e.message);}};
 let f;
 part('controls',controls);
 part('figures',()=>{f=figures();});
 if(!f)return;
 part('health',()=>window.hdgHealth&&window.hdgHealth.render(area));
 part('hero',()=>hero(f));part('summary',()=>summary(f));part('kpis',()=>kpis(f));
 part('trend',trend);part('goals',()=>goals(f));part('watch',watch);part('status',status);part('areas',areaGoals);
 part('week',week);part('visits',()=>visits(f));part('next',()=>next(f));part('more',more);
}
window.hdgRenderOverview=render;

const root=$('overview');
function press(e){
 const ar=e.target.closest('[data-area-open]');if(ar){openArea(ar.dataset.areaOpen);return;}
 const t=e.target.closest('button');if(!t)return;
 const d=t.dataset;
 if(t.id==='ovNoteClose'){try{localStorage.setItem(CLOSED,iso(new Date()));}catch(_){}$('ovSummary').innerHTML='';return;}
 if(t.id==='ovAll'){go('clubs');return;}
 if(d.area!==undefined){area=d.area;allWatch=allPaid=false;render();return;}
 if(d.trend){trendBy=d.trend;trend();return;}
 if(d.tier){tier=d.tier;areaGoals();return;}
 if(d.why!==undefined){explainGoals=!explainGoals;areaGoals();return;}
 if(d.more==='watch'){allWatch=!allWatch;watch();return;}
 if(d.more==='paid'){allPaid=!allPaid;more();return;}
 if(d.go){go(d.go);return;}
 if(d.explain){const x=window.hdgV682&&window.hdgV682.explain;if(x)x(d.explain);return;}
 if(d.club){if(typeof window.openClubDirectory==='function'&&window.openClubDirectory(d.club)!==false)return;
  const c=(db.clubs||[]).find(x=>String(x.number)===d.club);if(c&&typeof window.openClub==='function')window.openClub(c.id);}
}
root.addEventListener('click',press);
root.addEventListener('keydown',e=>{const ar=e.target.matches('[data-area-open]')&&e.target;if(ar&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openArea(ar.dataset.areaOpen);}});
function go(tab){const link=document.querySelector(`#hdgSide .nav-link[data-tab="${tab}"]`);if(link)link.click();else location.hash='#'+tab;}
$('ovSearch').addEventListener('input',e=>{query=e.target.value;watch();});
$('ovMore').addEventListener('toggle',()=>{try{more();}catch(err){console.error('Overview more',err&&err.message);}});

/* on a wide window the page controls sit in the top bar; on a phone they stay at the top of the page */
const tools=$('ovTools'),wide=matchMedia('(min-width:821px)');
tools.addEventListener('click',e=>{if(!root.contains(tools))press(e);});
function place(){
 const bar=document.querySelector('#hdgTop .hs-controls');
 if(wide.matches&&bar)bar.insertBefore(tools,bar.firstChild);else root.insertBefore(tools,root.firstChild);
}
wide.addEventListener('change',place);place();
window.addEventListener('hashchange',()=>setTimeout(render,60));
if(document.readyState==='complete')setTimeout(render,0);else window.addEventListener('load',()=>setTimeout(render,0));
})();
