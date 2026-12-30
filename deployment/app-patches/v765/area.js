/* v765: the Area Directors home (#area-overview). Status bar, Area board, needs-action list and the chosen club.
   Screens only: every figure comes from the app's own club, visit, renewal and task functions; nothing new is saved. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const H=v=>esc(v==null?'':v);
/* hand-added tasks are kept in the offline file only; the website's shared record refuses them */
const WEB=!!(window.hdgPersonalWorkspace&&window.hdgProjectsModel);
/* an Area Director is kept to their own Area and cannot change anything here */
const readOnly=()=>activeDashboardUser().role==='area-director';

/* ---------- icons ---------- */
const ICON={
 bill:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',
 clip:'<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 3h6v4H9zM9 14l2 2 4-4"/>',
 pin:'<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
 flag:'<path d="M5 21V4h11l-2 4 2 4H5"/>',
 target:'<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4.500"/><circle cx="12" cy="12" r="1"/>',
 users:'<circle cx="9" cy="8" r="3.200"/><path d="M3 19c0-3.300 2.700-5 6-5s6 1.700 6 5M16 5.500a3 3 0 0 1 0 5.800M18 14.500c2 .7 3 2.200 3 4.500"/>',
 tick:'<path d="m5 12 4 4 10-10"/>',
 x:'<path d="m6 6 12 12M18 6 6 18"/>',
 alert:'<path d="M12 4 2.500 20h19zM12 10v4.500M12 17.500v.5"/>',
 pen:'<path d="M4 20l1-4L16 5l3 3L8 19l-4 1zM14 7l3 3"/>',
 open:'<path d="M7 17 17 7M9 7h8v8"/>',
 dots:'<circle cx="5" cy="12" r="1.300"/><circle cx="12" cy="12" r="1.300"/><circle cx="19" cy="12" r="1.300"/>',
 file:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
 down:'<path d="M12 4v12m0 0-5-5m5 5 5-5M5 20h14"/>',
 bulb:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 11c.6.5 1 1.200 1 2h5c0-.8.4-1.500 1-2A6 6 0 0 0 12 3z"/>',
 wa:'<path d="M4 20l1.400-4.200A8 8 0 1 1 8.400 18.700z"/><path d="M9 9.500c.5 2.500 3 5 5.500 5.500l1-1.500-2-1-1 1c-1-.5-2-1.500-2.500-2.500l1-1-1-2z"/>'
};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
const ico=(icon,label,attrs='',cls='ds-quiet')=>`<button type="button" class="ds-btn ds-m ${cls} ds-ico" aria-label="${H(label)}" ${attrs}>${svg(icon)}</button>`;

/* ---------- the data ---------- */
const today=()=>cspCalendarDate();
const bare=v=>String(v||'').replace(/^0+/,'');
const short=c=>(taskClubShortName({clubNumber:c.number})||c.name||'');
const areaCodes=()=>(db.areas||[]).map(a=>a.code);
/* an Area's colour goes by its place in the Area list; it only marks which Area something is */
const toneOf=code=>`var(--ds-area-${Math.max(0,areaCodes().indexOf(code))%4+1})`;
const directorOf=code=>String((db.areas||[]).find(a=>a.code===code)?.director||'').trim();
const adName=code=>directorOf(code)||`Area ${code}`;
const plural=(n,word,many)=>`${n} ${n===1?word:many||word+'s'}`;
const daysTo=iso=>Math.round((Date.parse(iso)-Date.parse(today()))/86400000);
const currentRound=()=>today()>=hdgDeadlines().visitR2Start?2:1;
const visitState=(c,round)=>clubVisitCompleted(c,round)?'done':clubVisitReport(c,round)?.status==='Draft'?'draft':hdgVisitState(c,round).state==='overdue'?'late':'need';
/* March renewals until their deadline has passed, then September's */
const renewMonth=()=>today()<=hdgDeadlines().renewal?'March':'September';

function facts(c){
 const m=hdgClubRowModel(c),ren=renewMonth()==='March'?m.renewedMar:m.renewedSep;
 return {c,m,id:c.id,area:m.area,name:short(c),number:hdgClubNo(c.number),paid:m.paid,csp:m.csp,r1:visitState(c,1),r2:visitState(c,2),
  ren,behind:ren.base>0&&ren.n/ren.base<.8,full:ren.base>0&&ren.n>=ren.base,dist:!!m.level};
}
const shownArea=()=>readOnly()?activeDashboardUser().area:ui.area;
const allFacts=()=>roleClubs().map(facts);

/* one goal: its name, icon, how a club looks on the board [state, icon, extra text] and whether it counts */
const CSP_LOOK={credited:['ok','tick'],missed:['bad','x'],unverified:['dr','pen'],pending:['need','']};
const VISIT_LOOK={done:['ok','tick'],draft:['dr','pen'],late:['bad','alert'],need:['need','']};
const GOALS={
 paid:['Dues','bill',f=>f.paid?['ok','tick']:['bad','x'],f=>f.paid,'Dues paid'],
 csp:['Success Plan','clip',f=>CSP_LOOK[f.csp.state]||CSP_LOOK.unverified,f=>f.csp.state==='credited','Success Plan'],
 r1:['Round 1','pin',f=>VISIT_LOOK[f.r1],f=>f.r1==='done','Round 1 visit'],
 r2:['Round 2','flag',f=>VISIT_LOOK[f.r2],f=>f.r2==='done','Round 2 visit'],
 dcp:['Club goals','target',f=>[f.dist?'ok':f.m.goals>=3?'cl':'need',f.dist?'tick':'',`${f.m.goals}/10`],f=>f.dist,'Club goals'],
 ren:['Renewals','users',f=>f.full?['ok','tick']:[!f.ren.base?'need':f.behind?'dr':'cl','',`${f.ren.n}/${f.ren.base}`],f=>f.full,'Renewals']
};
const STATE_WORD={ok:'done',cl:'close',dr:'draft or behind',bad:'missed or late',need:'still to do'};
const countOf=(list,key)=>list.filter(GOALS[key][3]).length;

/* what needs following up: [key, chip, icon, tone, test, line, pill] */
const ISSUES=[
 ['paid','Not paid','bill','bad',f=>!f.paid,()=>'Dues not paid'],
 ['late','Visit overdue','pin','bad',f=>f.r1==='late'||f.r2==='late',f=>`Round ${f.r1==='late'?1:2} visit overdue`],
 ['csp','No Success Plan','clip','warn',f=>f.csp.state==='missed'||f.csp.state==='unverified',f=>f.csp.state==='missed'?'Success Plan missed':'Success Plan not confirmed'],
 ['ren','Renewals behind','users','warn',f=>f.behind,()=>'Renewals behind']
];
const toneOfIssue=(issue,f)=>issue[0]==='csp'&&f.csp.state==='missed'?'bad':issue[3];
const issuesOf=list=>ISSUES.flatMap(issue=>list.filter(issue[4]).map(f=>({f,issue,tone:toneOfIssue(issue,f)})));

/* the newest visit report date in an Area */
const lastVisit=code=>roleScopedReports().filter(r=>r.type==='clubVisit'&&r.area===code&&['Completed','Submitted'].includes(String(r.status||''))&&r.date).map(r=>r.date).sort().pop()||'';
/* Visits can be marked done by the Toastmasters import with no report typed here: say so instead of "no visit report yet" (Opus review, 30 Dec) */
const importVisits=code=>(db.database.clubs||[]).some(c=>hdgClubRowModel(c).area===code&&(clubVisitCompleted(c,1)||clubVisitCompleted(c,2)));
const lastVisitText=code=>{const d=lastVisit(code);return d?`last visit ${hdgDayMonth(d)}`:importVisits(code)?'visits imported':'no visit report yet';};

function nextStep(f){
 const ro=readOnly();
 if(!f.paid)return `Dues are not paid${f.m.members<8?' and the club is below 8 members':''}. ${ro?'Call':'Ask the Area Director to call'} the club president this week.`;
 if(f.r1==='late'||f.r2==='late')return `The Round ${f.r1==='late'?1:2} visit is overdue. ${ro?'Visit the club before its next meeting and send the report.':'Ask the Area Director to visit before the next meeting.'}`;
 if(f.csp.state==='missed')return 'The Club Success Plan deadline has passed. Check with the club what was sent in.';
 if(f.csp.state==='unverified')return 'The Club Success Plan is not confirmed. Ask the club to send it in.';
 if(f.csp.state==='pending')return `The Club Success Plan is due ${hdgDayMonth(f.csp.deadline)}. Ask the club to send it in.`;
 if(f.behind)return `${plural(f.ren.base-f.ren.n,'member')} still to renew to ${renewMonth()}.`;
 if(f.dist)return `Meets ${f.m.level} now. Keep renewals up through March.`;
 return `${String(f.m.outlook).replace(/\s*·\s*/g,'. ')} for Distinguished.`.replace(/^All thresholds met for Distinguished\.$/,'All thresholds met.');
}

/* ---------- screen state ---------- */
const ui={area:'',goal:'',chip:'all',sel:'',open:false,pop:false,busy:false};
const inArea=f=>!shownArea()||f.area===shownArea();
function chooseSelected(list){
 let f=list.find(x=>x.id===ui.sel);
 if(!f){f=issuesOf(list)[0]?.f||list[0]||null;ui.sel=f?f.id:'';}
 return f;
}

/* ---------- status bar ---------- */
const pill=(text,tone='')=>`<span class="ad-pill${tone?` p-${tone}`:''}">${H(text)}</span>`;
function visitPill(list,round){
 const due=round===1?hdgDeadlines().visitR1:hdgDeadlines().visitR2,key=round===1?'r1':'r2',days=daysTo(due);
 const late=list.filter(f=>f[key]==='late').length;
 if(late)return pill(`${late} overdue · was due ${hdgDayMonth(due)}`,'bad');
 if(list.length&&list.every(f=>f[key]==='done'))return pill('All done','good');
 return pill(`By ${hdgDayMonth(due)} · ${days===0?'today':plural(days,'day')}`,'info');
}
function statusHTML(all){
 const list=all.filter(inArea),n=list.length,unpaid=n-countOf(list,'paid'),noCsp=n-countOf(list,'csp');
 const cell=(icon,label,done,note)=>`<div class="ad-kc"><p class="ad-kl"><i class="ad-ic">${svg(icon)}</i><span>${label}</span></p><p class="ad-kv"><b>${done}</b> <small>/ ${n}</small></p><p>${note}</p></div>`;
 const top=cell('bill','Dues paid',countOf(list,'paid'),unpaid?pill(`${unpaid} unpaid`,'bad'):pill('All paid','good'))
  +cell('clip','Success Plans in',countOf(list,'csp'),noCsp?pill(`${noCsp} missing`,'warn'):pill('All in','good'))
  +cell('pin','Round 1 visits',countOf(list,'r1'),visitPill(list,1))
  +cell('flag','Round 2 visits',countOf(list,'r2'),visitPill(list,2));
 const codes=readOnly()?[shownArea()]:areaCodes();
 const ads=codes.map(code=>{
  const own=all.filter(f=>f.area===code),done=['paid','csp','r1','r2'].reduce((s,k)=>s+countOf(own,k),0);
  const found=issuesOf(own),need=new Set(found.map(x=>x.f.id)).size,red=found.some(x=>x.issue[0]==='paid'||x.issue[0]==='late');
  const inner=`<span class="ad-kl"><span class="ad-ab">${H(code)}</span><span><strong>${H(adName(code))}</strong><small>${H(`${plural(own.length,'club')} · ${lastVisitText(code)}`)}</small></span></span>
   <span class="ad-kv"><b>${done}</b> <small>/ ${own.length*4} checks</small></span><span>${need?pill(`${plural(need,'club')} ${need===1?'needs':'need'} action`,red?'bad':'warn'):pill(own.length?'All on track':'No clubs yet',own.length?'good':'')}</span>`;
  return readOnly()?`<div class="ad-kc" style="--area:${toneOf(code)}">${inner}</div>`
   :`<button type="button" class="ad-kc" style="--area:${toneOf(code)}" data-act="toggle" data-v="${H(code)}" aria-pressed="${ui.area===code}" title="${ui.area===code?'Show all Areas':`Open Area ${H(code)}`}">${inner}</button>`;
 }).join('');
 return `<div class="ad-kg${readOnly()?' is-one':''}">${top}${ads}</div>`;
}

/* ---------- Area board ---------- */
function tileHTML(f,key){
 const [state,icon,extra]=GOALS[key][2](f),what=`${f.c.name} · ${GOALS[key][4]}: ${STATE_WORD[state]}${extra?` (${extra})`:''}`;
 return `<button type="button" class="ad-tile is-${state}" data-act="club" data-id="${H(f.id)}" data-goal="${key}"${f.id===ui.sel?' aria-current="true"':''} aria-label="${H(what)}" title="${H(`${f.c.name} · Club ${f.number}`)}">${icon?svg(icon):''}<span>${H(f.name)}</span>${extra?`<em>${H(extra)}</em>`:''}</button>`;
}
function countPill(list,key){
 const done=countOf(list,key),bad=list.some(f=>GOALS[key][2](f)[0]==='bad');
 return `<span class="ad-pill ad-end${list.length&&done===list.length?' p-good':bad?' p-bad':''}">${done} / ${list.length}</span>`;
}
const legend=()=>`<p class="ad-legend"><span><i class="k-ok"></i>Done</span><span><i class="k-cl"></i>Close</span><span><i class="k-dr"></i>Draft or behind</span><span><i class="k-bad"></i>Missed or late</span><span><i class="k-need"></i>Still to do</span></p>`;
function boardHTML(all){
 const code=shownArea(),round=currentRound();
 if(!ui.goal)ui.goal=round===2?'r2':'r1';
 if(!code){
  const chips=Object.entries(GOALS).map(([k,g])=>`<button type="button" class="ds-chip" data-act="goal" data-v="${k}" aria-pressed="${ui.goal===k}">${g[0]} <b>${countOf(all,k)}</b></button>`).join('');
  const rows=areaCodes().map(a=>{
   const own=all.filter(f=>f.area===a);if(!own.length)return '';
   return `<div class="ad-brow" style="--area:${toneOf(a)}"><div class="ad-who"><span class="ad-ab">${H(a)}</span><div><p>${H(adName(a))}</p><small>${plural(own.length,'club')}</small></div></div><div class="ad-tiles">${own.map(f=>tileHTML(f,ui.goal)).join('')}</div>${countPill(own,ui.goal)}</div>`;
  }).join('');
  return `<section class="ad-card ad-board" aria-label="Area board"><header><h2>Area board · ${GOALS[ui.goal][4]}</h2><small>Each tile is a club. Click it to see the club.</small></header>
   <div class="ad-goals" role="group" aria-label="Goal">${chips}</div>${rows||'<p class="ad-empty">No clubs yet.</p>'}${legend()}</section>`;
 }
 const own=all.filter(f=>f.area===code);
 const rows=Object.entries(GOALS).map(([k,g])=>`<div class="ad-brow" style="--area:${toneOf(code)}"><div class="ad-who"><span class="ad-ic">${svg(g[1])}</span><div><p>${g[0]}</p></div></div><div class="ad-tiles">${own.map(f=>tileHTML(f,k)).join('')}</div>${countPill(own,k)}</div>`).join('');
 return `<section class="ad-card ad-board" aria-label="Area board"><header><h2>Area ${H(code)} · ${plural(own.length,'club')}</h2><small>Each row is one goal. Click a club to see it.</small></header>
  ${own.length?rows:'<p class="ad-empty">No clubs in this Area yet.</p>'}${legend()}</section>`;
}

/* ---------- needs action ---------- */
const taskTitle=(f,line)=>`${f.name}: ${line}`;
const openTask=(f,title)=>(db.database?.tasks||[]).find(t=>t.type==='manual'&&!t.completed&&bare(t.clubNumber)===bare(f.c.number)&&t.title===title);
const canTask=()=>!readOnly()&&!WEB;
function rowAction(x){
 const {f,issue}=x,line=issue[5](f);
 if(issue[0]==='late'&&canTask())return openTask(f,taskTitle(f,line))
  ?ico('tick','The task is on the list. Open tasks','data-act="tasks"')
  :ico('clip','Make a task for the Area Director',`data-act="task" data-id="${H(f.id)}" data-v="${issue[0]}"`);
 return ico('open','Open club',`data-act="open-club" data-id="${H(f.id)}"`);
}
function listHTML(all){
 const list=all.filter(inArea),items=issuesOf(list);
 if(ui.chip!=='all'&&!items.some(x=>x.issue[0]===ui.chip))ui.chip='all';
 const shown=items.filter(x=>ui.chip==='all'||x.issue[0]===ui.chip);
 const chip=(key,label,n)=>`<button type="button" class="ds-chip" data-act="chip" data-v="${key}" aria-pressed="${ui.chip===key}">${label} <b>${n}</b></button>`;
 const chips=chip('all','All',items.length)+ISSUES.map(i=>{const n=items.filter(x=>x.issue===i).length;return n?chip(i[0],i[1],n):'';}).join('');
 const rows=shown.map(x=>{
  const {f,issue,tone}=x;
  return `<div class="ad-row" style="--area:${toneOf(f.area)}"${f.id===ui.sel?' data-current':''}><span class="ad-ic t-${tone}">${svg(issue[2])}</span>
   <button type="button" class="ad-rmain" data-act="club" data-id="${H(f.id)}"${f.id===ui.sel?' aria-current="true"':''}><b>${H(`${f.name} · ${issue[5](f)}`)}</b><small>${H([f.area,f.number?`Club ${f.number}`:'',plural(f.m.members,'member'),directorOf(f.area)?`AD ${directorOf(f.area)}`:''].filter(Boolean).join(' · '))}</small></button>
   ${pill(tone==='bad'?'Needs action':'Follow up',tone)}${rowAction(x)}</div>`;
 }).join('');
 const source=hdgSourceLine(list.map(f=>f.m)).short;
 return `<section class="ad-card ad-list" aria-label="Needs action"><div class="ad-lh" role="group" aria-label="Kind of follow-up">${chips}</div>
  <div class="ad-rows">${rows||'<p class="ad-empty">Nothing to follow up.</p>'}</div>
  <p class="ad-foot">${H(`${plural(shown.length,'thing')} to follow up · ${source}`)}</p></section>`;
}

/* ---------- the chosen club ---------- */
/* the Area Director's own member record, for the WhatsApp number */
function directorPhone(code){
 const name=normalized(directorOf(code));if(!name)return '';
 const found=activeMembers().find(m=>m.phone&&(normalized(m.name)===name||memberNicknames(m).some(a=>normalized(a)===name)));
 const digits=String(found?.phone||'').replace(/[^\d]/g,'').replace(/^0/,'62');
 return digits.length>7?digits:'';
}
const initials=name=>String(name||'').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0].toUpperCase()).join('')||'AD';
function panelHTML(f){
 if(!f)return '<p class="ad-empty">No clubs yet.</p>';
 const ro=readOnly(),code=f.area,late=f.r1==='late'||f.r2==='late',round=currentRound();
 const chg=f.m.change>0?`+${f.m.change}`:f.m.change<0?`−${-f.m.change}`:'±0';
 const goalTone=f.dist?'good':f.m.goals>=3?'blue':'warn';
 const dot=t=>`<i class="ad-dot t-${t}" aria-hidden="true"></i>`;
 const visitText={done:'Report done',draft:'Draft',late:'',need:''};
 const visit=(n,state)=>{const due=n===1?hdgDeadlines().visitR1:hdgDeadlines().visitR2;return [`Round ${n} visit`,dot({done:'good',draft:'warn',late:'bad',need:'need'}[state]),state==='late'?`Overdue · deadline ${hdgDayMonth(due)}`:state==='need'?`By ${hdgDayMonth(due)}`:state==='done'&&!clubVisitReport(f.c,n)?'Done · imported':visitText[state]];};
 const csp={credited:['good','In'],missed:['bad',`Missed · was due ${hdgDayMonth(f.csp.deadline)}`],unverified:['warn','Not confirmed'],pending:['need',`Due ${hdgDayMonth(f.csp.deadline)}`]}[f.csp.state]||['warn','Not confirmed'];
 const share=f.ren.base?Math.min(1,f.ren.n/f.ren.base):0,renTone=f.full?'good':!f.ren.base?'none':f.behind?'warn':'blue';
 const five=`<span class="ad-score t-${renTone}" aria-hidden="true">${[1,2,3,4,5].map(i=>`<i${i<=Math.round(share*5)?' class="on"':''}></i>`).join('')}</span>`;
 const checks=[['Dues',dot(f.paid?'good':'bad'),f.paid?'Paid for October':'Not paid'],['Success Plan',dot(csp[0]),csp[1]],visit(1,f.r1),visit(2,f.r2),['Renewals',five,`${f.ren.n} of ${f.ren.base} to ${renewMonth()}`]];
 const line=ISSUES.find(i=>i[4](f)),title=line?taskTitle(f,line[5](f)):'';
 const task=!canTask()||!title?'':openTask(f,title)?ico('tick','The task is on the list. Open tasks','data-act="tasks"'):ico('clip','Make a task',`data-act="task" data-id="${H(f.id)}" data-v="${line[0]}"`);
 const menu=ui.pop?`<div class="ad-pop" role="menu"><button type="button" role="menuitem" data-act="visit" data-id="${H(f.id)}">${svg('pin')}Round ${round} visit report</button>${ro?'':`<button type="button" role="menuitem" data-act="edit-club" data-id="${H(f.id)}">${svg('pen')}Edit club</button>`}</div>`:'';
 const director=adName(code),phone=ro?'':directorPhone(code);
 const hello=`Hi ${director.split(/\s+/)[0]}, about ${f.name}: `;
 const wa=ro?'':`<a class="ds-btn ds-m ds-quiet ds-ico" href="https://wa.me/${phone}?text=${encodeURIComponent(hello)}" target="_blank" rel="noopener" aria-label="${phone?'WhatsApp the Area Director':'WhatsApp: choose the chat'}">${svg('wa')}</a>`;
 return `<div class="ad-pills">${f.paid?`<span class="ad-pill p-good">${svg('tick')}Paid</span>`:`<span class="ad-pill p-bad">${svg('x')}Not paid</span>`}<span class="ad-pill p-info">${svg('pin')}Area ${H(code)}</span>${late?`<span class="ad-pill p-bad">${svg('alert')}Visit overdue</span>`:''}${f.m.flag?pill(f.m.flag.text,f.m.flag.tone==='red'?'bad':'warn'):''}</div>
  <h2>${H(f.c.name)}</h2>
  <p class="ad-dim">${f.number?`Club ${H(f.number)} · `:''}${H(code)} · <b>${f.m.members}</b> members <span class="${f.m.change>0?'is-up':f.m.change<0?'is-down':''}">${chg}</span> since July</p>
  <div class="ad-acts"><button type="button" class="ds-btn ds-m ds-pri" data-act="open-club" data-id="${H(f.id)}">${svg('open')}<span>Open club</span></button>${task}<span class="ad-popwrap">${ico('dots','More',`data-act="more" aria-haspopup="menu" aria-expanded="${ui.pop}"`)}${menu}</span></div>
  <div class="ad-over"><div><h3>Club goals (DCP)</h3>${pill(`${f.m.goals} of 10${f.dist?` · ${f.m.level}`:''}`,goalTone)}</div>
   <span class="ad-scale t-${goalTone}" aria-hidden="true">${Array.from({length:10},(_,i)=>`<i${i<f.m.goals?' class="on"':''}></i>`).join('')}</span>
   <p class="ad-ends"><span>0</span><span>5 = Distinguished</span><span>10</span></p></div>
  <h3 class="ad-sec">The five checks</h3>
  <ul class="ad-checks">${checks.map(([label,mark,text])=>`<li><span>${label}</span>${mark}<span>${H(text)}</span></li>`).join('')}</ul>
  <div class="ad-next">${svg('bulb')}<p><b>Next step</b>${H(nextStep(f))}</p></div>
  <div class="ad-adc"><span class="ad-av" style="--area:${toneOf(code)}">${H(initials(director))}</span><div><p>${H(director)}</p><small>${H(`Area ${code} Director · ${lastVisitText(code)}`)}</small></div>${wa}</div>`;
}

/* ---------- top bar and breadcrumb ---------- */
const section=()=>$('area-overview');
const visible=()=>{const s=section();return !!s&&!s.hidden;};
/* below this width the chosen club opens over the page instead of beside it */
const narrow=()=>matchMedia('(max-width:1180px)').matches;
function topbar(){
 const top=$('hdgTop');if(!top)return null;
 let el=$('adTop');
 if(!el){el=document.createElement('div');el.id='adTop';el.className='no-print';top.insertBefore(el,top.querySelector('.hs-controls'));el.addEventListener('click',onClick);}
 return el;
}
function crumb(){
 const h=$('pageTitle');if(!h)return;
 let el=$('adCrumb');
 if(!el){h.insertAdjacentHTML('afterend','<i id="adCrumbSep" aria-hidden="true">/</i><span id="adCrumb"></span>');el=$('adCrumb');h.addEventListener('click',()=>{if(visible()&&ui.area){ui.area='';ui.pop=false;render();}});}
 const code=visible()?shownArea():'';
 el.hidden=$('adCrumbSep').hidden=!code;el.textContent=code?`Area ${code}`:'';
 h.classList.toggle('ad-back',!!code&&!readOnly());
}
function drawTop(){
 const el=topbar(),on=visible();
 document.body.classList.toggle('ad-on',on);
 crumb();
 if(!el)return;
 el.hidden=!on;
 if(!on){el.replaceChildren();return;}
 const seg=readOnly()?`<span class="ad-locked">Area ${H(shownArea())}</span>`
  :`<div class="ds-seg" role="group" aria-label="Area">${[['','All areas'],...areaCodes().map(a=>[a,a])].map(([v,l])=>`<button type="button" data-act="area" data-v="${H(v)}" aria-pressed="${ui.area===v}">${H(l)}</button>`).join('')}</div>`;
 const reports=roleScopedReports().filter(r=>r.type==='clubVisit').length;
 const download=shownArea()?'Download the Area report (PowerPoint)':'Download the Situation report (PowerPoint)';
 el.innerHTML=`<div class="ad-switch">${seg}</div><div class="ad-icons">${ico('file',`Visit reports (${reports})`,'data-act="reports"')}${ico('down',download,`data-act="download"${ui.busy?' disabled':''}`)}</div>`;
}

/* ---------- actions ---------- */
async function download(){
 if(ui.busy||typeof window.exportCanvaPptx!=='function')return;
 const code=shownArea();ui.busy=true;drawTop();
 window.__hdgArea=code;
 try{await window.exportCanvaPptx('situation');}
 catch(e){console.error('Area report',e&&e.message);alert('The report could not be made. Your data is unaffected.');}
 finally{delete window.__hdgArea;ui.busy=false;drawTop();}
}
function makeTask(f,key){
 if(!canTask())return;
 const issue=ISSUES.find(i=>i[0]===key);if(!issue)return;
 const title=taskTitle(f,issue[5](f));if(openTask(f,title))return;
 ensureCentralDatabase(db);
 const u=activeDashboardUser(),ad=Object.values(dashboardUserCatalog()).find(x=>x.role==='area-director'&&x.area===f.area),note=nextStep(f);
 db.database.tasks=db.database.tasks||[];
 db.database.tasks.unshift({id:`task-${uid()}`,type:'manual',title,notes:note,detail:note,priority:'medium',dueDate:'',assignedUser:ad?.id||u.id,createdBy:u.id,category:'Manual',target:'area',clubNumber:f.c.number,completed:false,createdAt:new Date().toISOString()});
 saveData();window.hdTasksDraw?.();render();
}
function select(id){
 ui.sel=id;ui.pop=false;ui.open=narrow();render();
}
function act(name,b){
 const v=b.dataset.v,f=b.dataset.id?allFacts().find(x=>x.id===b.dataset.id):null;
 if(name!=='more'&&ui.pop&&!b.closest('.ad-pop'))ui.pop=false;
 if(name==='area'){ui.area=v;ui.chip='all';ui.open=false;render();}
 else if(name==='toggle'){ui.area=ui.area===v?'':v;ui.chip='all';ui.open=false;render();}
 else if(name==='goal'){ui.goal=v;render();}
 else if(name==='chip'){ui.chip=v;render();}
 else if(name==='club'&&f)select(f.id);
 else if(name==='more'){ui.pop=!ui.pop;render();}
 else if(name==='close')closeSheet();
 else if(name==='reports')window.openVisitReports();
 else if(name==='download')download();
 else if(name==='tasks'){ui.open=false;drawSheet();location.hash='#tasks';}
 else if(name==='open-club'&&f){if(ui.open){ui.open=false;drawSheet();}openClubDirectory(f.c.number);}
 else if(name==='visit'&&f){ui.pop=false;ui.open=false;drawSheet();window.hdOpenVisitTask({id:`visit-r${currentRound()}:${f.c.number}`});}
 else if(name==='edit-club'&&f&&!readOnly()){ui.pop=false;ui.open=false;drawSheet();editClub(f.id);}
 else if(name==='task'&&f)makeTask(f,v);
}
function onClick(e){const b=e.target.closest('[data-act]');if(b&&!b.disabled)act(b.dataset.act,b);}
function onKey(e){if(e.key==='Escape'&&ui.pop){e.preventDefault();e.stopPropagation();ui.pop=false;render();document.querySelector('.ad-popwrap>button')?.focus();}}

/* ---------- drawing ---------- */
function sheetBox(){
 let d=$('adSheet');
 if(!d){
  d=document.createElement('dialog');d.id='adSheet';d.setAttribute('aria-label','Club');document.body.appendChild(d);
  d.addEventListener('cancel',e=>{e.preventDefault();closeSheet();});
  d.addEventListener('click',e=>{if(e.target===d){closeSheet();return;}onClick(e);});
  d.addEventListener('keydown',onKey);
 }
 return d;
}
/* the tooltip has to be inside an open dialog, or the dialog covers it */
function keepTip(into){const tip=$('dsTip');if(tip){tip.classList.remove('show');into.appendChild(tip);}}
function drawSheet(f){
 const d=sheetBox(),want=visible()&&ui.open&&narrow();
 if(want&&f===undefined)f=allFacts().find(x=>x.id===ui.sel)||null;
 if(!want||!f){if(d.open){keepTip(document.body);d.close();}d.replaceChildren();return;}
 const y=d.querySelector('.ad-sheet')?.scrollTop||0,same=d.dataset.id===f.id;
 const held=d.contains(document.activeElement)?describe(document.activeElement):'';
 d.dataset.id=f.id;
 d.innerHTML=`<div class="ad-sheet"><div class="ad-close">${ico('x','Close','data-act="close"')}</div><div class="ad-panel">${panelHTML(f)}</div></div>`;
 if(!d.open){d.showModal();keepTip(d);d.querySelector('.ad-close button')?.focus({preventScroll:true});}
 if(same){d.querySelector('.ad-sheet').scrollTop=y;if(held)d.querySelector(held)?.focus({preventScroll:true});}
}
function closeSheet(){ui.open=false;ui.pop=false;drawSheet();document.querySelector(`#adBody [data-act="club"][data-id="${CSS.escape(ui.sel)}"]`)?.focus({preventScroll:true});}
function describe(el){
 if(!el.dataset?.act)return '';
 /* the same club can have a button on the board, in the list and in the panel */
 const part=['.ad-board','.ad-list','#adPanel','.ad-kg'].find(x=>el.closest(x));
 let s=`${part?part+' ':''}[data-act="${el.dataset.act}"]`;
 for(const k of ['id','v','goal'])if(el.dataset[k]!=null)s+=`[data-${k}="${CSS.escape(el.dataset[k])}"]`;
 return s;
}
function render(){
 const root=$('adBody');if(!root)return;
 if(readOnly())ui.area='';
 if(!visible()){drawTop();drawSheet();return;}
 const all=allFacts(),f=chooseSelected(all.filter(inArea));
 const active=document.activeElement,focus=active&&(root.contains(active)||$('adTop')?.contains(active))?describe(active):'';
 const side=$('adPanel'),same=side&&side.dataset.id===ui.sel,y=side?.scrollTop||0;
 drawTop();
 root.innerHTML=`${statusHTML(all)}<div class="ad-cols"><div class="ad-left">${boardHTML(all)}${listHTML(all)}</div><article class="ad-card ad-side ad-panel" id="adPanel" data-id="${H(ui.sel)}">${panelHTML(f)}</article></div>`;
 if(same)$('adPanel').scrollTop=y;
 if(focus){const el=root.querySelector(focus)||$('adTop')?.querySelector(focus);el?.focus({preventScroll:true});}
 drawSheet(f);
}
window.hdAreaDraw=render;

function mount(){
 const sec=section();if(!sec)return;
 sec.addEventListener('click',onClick);
 sec.addEventListener('keydown',onKey);
 document.addEventListener('click',e=>{if(ui.pop&&!e.target.closest('.ad-popwrap')){ui.pop=false;render();}});
 window.addEventListener('resize',()=>{if(visible())drawSheet();});
 new MutationObserver(()=>{if(sec.hidden){ui.open=false;ui.pop=false;drawTop();drawSheet();}else render();}).observe(sec,{attributes:true,attributeFilter:['hidden']});
 if(!sec.hidden)render();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
