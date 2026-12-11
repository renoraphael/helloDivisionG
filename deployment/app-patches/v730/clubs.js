/* v730: the Area page and the Clubs page are one design drawn from one model, so a figure cannot differ between them.
   Members, goals and growth: clubRecognition (the DCP report model, window.hdgDcpModel; the club record only where the report has nothing).
   Renewals: member records (db.database memberships, or the club's manual override). CSP: clubCspRecognitionStatus (with hdgOfficialCsp).
   Visits: the saved visit reports and the club's visited flags. Location and format: the club record. */
const HDG_AWARDS=['Distinguished','Select Distinguished',"President's Distinguished",'Smedley Distinguished'];
const hdgAwardRank=level=>HDG_AWARDS.indexOf(level)+1;
/* Club awards, worked out with the app's own engine (hdgClubAwardLevel, the one clubRecognition uses). Also the deck's. */
function hdgClubOutlook(c){
 const plural=(k,word)=>`${k} ${word}${k===1?'':'s'}`;
 const goalsFor=r=>{for(let g=0;g<=10;g++)if(hdgAwardRank(hdgClubAwardLevel(1000,1000,g,true))>=r)return g;return 10;};
 const rec=clubRecognition(c),official=clubOfficialRecognition(c),level=official||(rec.distinguished?rec.level:''),state=rec.cspStatus.state;
 const membersFor=r=>{for(let k=0;k<=60;k++)if(hdgAwardRank(hdgClubAwardLevel(rec.members+k,rec.net+k,goalsFor(r),true))>=r)return k;return 60;};
 const goals=Math.max(0,goalsFor(1)-rec.goals),members=membersFor(1);
 const ready=[...HDG_AWARDS].reverse().find(a=>membersFor(hdgAwardRank(a))===0)||'';
 const needs=[goals?plural(goals,'goal'):'',members?plural(members,'member'):''].filter(Boolean).join(' and ');
 const plan=state==='credited'?'':state==='pending'?'Success Plan due':'Success Plan not confirmed';
 return {c,rec,level,ready,gap:goals+members+(plan?1:0),group:level?'done':state==='missed'?'out':'reach',needs:[needs?`Needs ${needs}`:'',plan].filter(Boolean).join(' · ')||'All thresholds met'};
}

const V730_SHORT={'needs support':'Needs support','improvement recommended':'Improve','below expectations':'Below','meets expectations':'Meets','exceeds expectations':'Exceeds','far exceeds expectations':'Far exceeds','great':'Great','exceptional':'Exceptional'};
const hdgDayMonth=iso=>/^\d{4}-\d\d-\d\d$/.test(iso||'')?prettyDate(iso).replace(/ \d{4}$/,''):'';
function hdgVisitState(c,round,today=cspCalendarDate()){
 const deadline=round===1?hdgDeadlines().visitR1:hdgDeadlines().visitR2;
 if(clubVisitCompleted(c,round)){
  const r=clubVisitReport(c,round);
  if(!r||!['Completed','Submitted'].includes(String(r.status||'')))return {state:'noreport'};
  const rating=v730Has(r.summaryScore)?String(r.summaryScore).trim():'',at=v730Level('summaryScore',rating);
  return {state:'report',id:r.id,date:r.date||'',rating,word:V730_SHORT[rating.toLowerCase().replace(/expectation\b/,'expectations')]||rating||'Visited',tone:at?at.tone:'plain',level:at?at.level:0};
 }
 return {state:today>deadline?'overdue':today.slice(0,7)===deadline.slice(0,7)?'month':'due',deadline};
}
function hdgClubRowModel(c){
 const o=hdgClubOutlook(c),rec=o.rec,rp=renewalPerformance(c),susp=suspensionAssessment(c),base=n(c.baseMembers);
 const r1=hdgVisitState(c,1),r2=hdgVisitState(c,2);
 const flag=susp.risk?{text:'At risk',tone:'red',title:`Suspension risk${susp.reason?`: ${susp.reason}`:''}`}:rec.members<8?{text:'Below 8',tone:'amber',title:'Needs 8 members by 31 Mar 2027'}:null;
 return {
  club:c,id:c.id,number:String(c.number||''),name:c.name||'',area:c.area||'',
  city:c.city||'',region:c.island||'',format:[c.mode,c.clubType].filter(Boolean).join(' · '),
  members:rec.members,base,change:rec.net,flag,paid:currentPaidClub(c),
  renewedMar:{n:rp.secured,base,pct:rp.rate},renewedSep:{n:rp.sepSecured,base,pct:rp.sepRate},
  goals:rec.goals,level:o.level,group:o.group,
  outlook:o.level||(o.group==='out'?'Out of reach: CSP missed':o.needs),
  csp:rec.cspStatus,r1,r2,
  move:r1.level&&r2.level?(r2.level>r1.level?'up':r2.level<r1.level?'down':'same'):'',
  needsAction:rec.cspStatus.state==='missed'||!!flag||r2.state==='overdue'
 };
}
/* Accent by state: green done, blue in progress, amber when the deadline month is here or the count is low, red for a real problem. */
function hdgClubStats(rows,today=cspCalendarDate()){
 const sum=f=>rows.reduce((s,r)=>s+f(r),0),total=rows.length;
 const count=(label,note,f,tone)=>{const k=rows.filter(f).length;return {label,note,value:`${k}/${total}`,progress:pct(k,Math.max(1,total)),tone:total&&k===total?'green':tone(k/Math.max(1,total))};};
 const visits=round=>{
  const get=r=>round===1?r.r1:r.r2,has=state=>rows.some(r=>get(r).state===state);
  return count(`Round ${round} visits`,`by ${round===1?'30 Nov':'31 May'}`,r=>['report','noreport'].includes(get(r).state),()=>has('overdue')?'red':has('month')?'amber':'blue');
 };
 const secured=sum(r=>r.renewedMar.n),base=sum(r=>r.base),rate=pct(secured,Math.max(1,base)),distinguished=rows.filter(r=>r.level).length;
 return [
  count('Paid clubs','Oct 2026 dues',r=>r.paid,share=>share<.5?'red':share<.75?'amber':'blue'),
  count('CSP','Success Plan',r=>r.csp.state==='credited',share=>rows.some(r=>r.csp.state==='missed')?(share<.5?'red':'amber'):'blue'),
  visits(1),visits(2),
  {label:'Renewed to Mar',note:`${secured} of ${base}`,value:`${rate}%`,progress:Math.min(100,rate),tone:rate>=90?'green':rate<50&&today>='2027-03-01'?'red':rate<75&&today>='2027-03-01'?'amber':'blue'},
  {label:'Distinguished',note:'meets it now',value:String(distinguished),progress:pct(distinguished,Math.max(1,total)),tone:distinguished?'green':'blue'}
 ];
}

/* ---------- cells, the same on both pages ---------- */
/* The Overview's stat card (kpi-card): accent by state, thin progress bar. */
const hdgStatStrip=(rows,cls='')=>`<div class="hdg-stats ${cls}">${hdgClubStats(rows).map(s=>`<div class="card kpi-card tone-${s.tone}"><div class="kpi-head"><div class="kpi-label">${esc(s.label)}</div></div><div class="kpi-metric-row"><div class="kpi-value">${esc(s.value)}</div><div class="kpi-sub">${esc(s.note)}</div></div><div class="kpi-mini-progress" aria-hidden="true"><span style="width:${s.progress}%"></span></div></div>`).join('')}</div>`;
const hdgCell=(cls,label,html,title='')=>`<div class="hdg-cell ${cls}"${title?` title="${esc(title)}"`:''}>${label?`<span class="hdg-lab">${label}</span>`:''}${html}</div>`;
const hdgBar=value=>`<div class="hdg-bar" aria-hidden="true"><i style="width:${Math.max(0,Math.min(100,value))}%"></i></div>`;
const hdgRenewedCell=(m,key,label)=>hdgCell(key==='renewedMar'?'c-mar':'c-sep',label,`<span class="hdg-num-text">${m[key].n} of ${m[key].base}</span>${hdgBar(m[key].pct)}`,
 `${m[key].pct}% of the 1 July base${key==='renewedMar'?` · Oct 2026 dues: ${m.paid?'paid':'not paid'}`:''}`);
function hdgMembersCell(m){
 const change=m.change>0?`+${m.change}`:m.change<0?`−${-m.change}`:'±0';
 return hdgCell('c-members num','Members (vs 1 Jul)',`<span class="hdg-big">${m.members}</span><div class="hdg-sub hdg-chg ${m.change>0?'up':m.change<0?'down':'zero'}">${change}</div>${m.flag?`<span class="hdg-chip ${m.flag.tone}" title="${esc(m.flag.title||'')}">${m.flag.text}</span>`:''}`,`${change} since the 1 July base of ${m.base}`);
}
function hdgDcpCell(m){
 const bar=Array.from({length:10},(_,i)=>`<i class="${i<m.goals?'on':''}"></i>`).join('');
 return hdgCell('c-goals','DCP goals',`<div class="hdg-gline"><span class="hdg-goals" aria-hidden="true">${bar}</span><span>${m.goals}/10</span></div><div class="hdg-outlook ${m.group}">${esc(m.outlook)}</div>`,m.outlook);
}
function hdgCspCell(m){
 const s=m.csp.state;
 const html=s==='credited'?'<span class="hdg-quiet"><span class="hdg-dot top"></span>Done</span>':s==='missed'?'<span class="hdg-chip red">Missed</span>':`<span class="hdg-quiet">${s==='pending'?`Due ${hdgDayMonth(m.csp.deadline)}`:'Unverified'}</span>`;
 return hdgCell('c-csp','CSP',html,`${m.csp.label} · deadline ${prettyDate(m.csp.deadline)}`);
}
function hdgVisitCell(m,round){
 const v=round===1?m.r1:m.r2,label=`Round ${round} visit`,month=round===1?'Nov':'May';
 if(v.state==='report'){
  const arrow=round===2&&m.move?`<span class="hdg-move ${m.move}" title="${m.move==='up'?'Higher than':m.move==='down'?'Lower than':'Same as'} Round 1">${m.move==='up'?'↑':m.move==='down'?'↓':'→'}</span>`:'';
  return hdgCell('c-visit',label,`<button type="button" class="hdg-visit" data-report="${esc(v.id)}" aria-label="Open Round ${round} report for ${esc(m.name)}: ${esc(v.rating||'visited')}"><span class="hdg-line"><span class="hdg-dot ${v.tone}"></span>${esc(v.word)}${arrow}</span><span class="hdg-date">${esc((v.date>cspCalendarDate()?prettyDate(v.date):hdgDayMonth(v.date))||'No date')}</span></button>`,`${v.rating||'No summary rating'}${v.date?` · ${prettyDate(v.date)}`:''}`);
 }
 if(v.state==='noreport')return hdgCell('c-visit',label,'<span class="hdg-line hdg-quiet"><span class="hdg-dot plain"></span>Visited</span><span class="hdg-date">No report</span>');
 const html=v.state==='overdue'?'<span class="hdg-chip red">Overdue</span>':v.state==='month'?`<span class="hdg-chip amber">Due by ${month}</span>`:`<span class="hdg-line hdg-quiet">Due by ${month}</span>`;
 return hdgCell('c-visit',label,html,`Due ${prettyDate(v.deadline)}`);
}

/* ---------- the shared page ---------- */
const hdgView={area:{area:'',needs:false,q:'',sort:'name',down:false},clubs:{needs:false,q:'',sort:'name',down:false,more:false}};
function hdgSourceLine(rows){
 const clubs=rows.map(r=>r.club),dcp=clubs.map(c=>hdgDcpFacts(c)?.date).filter(Boolean).sort(),roster=latestMembershipSnapshotDate();
 const own=clubs.length-dcp.length,override=clubs.filter(c=>c.mar27Override!==null&&c.mar27Override!==undefined&&c.mar27Override!=='').length;
 return {
  short:[dcp.length?`DCP report ${prettyDate(dcp[dcp.length-1])}`:'No DCP report',roster?`member list ${prettyDate(roster)}`:'no member list'].join(' · '),
  full:[
   dcp.length?`Members and goals: DCP report ${prettyDate(dcp[dcp.length-1])}${own?` (club record for ${own})`:''}`:'Members and goals: club records',
   `Renewals: ${roster?`member list ${prettyDate(roster)}`:'member records'}${override?` (manual figure for ${override})`:''}`,
   'CSP: official credit',
   'Visits: dates of the saved reports'
  ].join(' · ')
 };
}
const hdgSorters={name:(a,b)=>a.area.localeCompare(b.area)||a.name.localeCompare(b.name),members:(a,b)=>a.members-b.members,renewed:(a,b)=>a.renewedMar.pct-b.renewedMar.pct,goals:(a,b)=>a.goals-b.goals};
function hdgShownRows(rows,page,area){
 const view=hdgView[page],q=normalized(view.q);
 const shown=rows.filter(r=>(!area||r.area===area)&&(!view.needs||r.needsAction)&&(!q||normalized([r.name,r.city,r.region,hdgClubNo(r.number),r.area].join(' ')).includes(q)));
 shown.sort((a,b)=>(hdgSorters[view.sort](a,b)||hdgSorters.name(a,b))*(view.down?-1:1));
 return shown;
}
function hdgTools(page,rows,areas,area){
 const view=hdgView[page],role=activeDashboardUser().role;
 const chips=(role==='area-director'?areas:[{code:''},...areas]).map(a=>`<button type="button" data-area="${esc(a.code)}" aria-pressed="${a.code===area}">${esc(a.code||'All')}</button>`).join('');
 const count=rows.filter(r=>r.needsAction&&(!area||r.area===area)).length;
 const more=page==='clubs'&&cspCalendarDate()<'2027-04-01'?`<button type="button" class="hdg-link" data-more aria-pressed="${view.more}">${view.more?'Fewer columns':'More columns'}</button>`:'';
 return `<div class="hdg-seg" role="group" aria-label="Area">${chips}</div><button type="button" class="hdg-toggle" ${count?'style="color:#ffd98c!important"':''} data-needs aria-pressed="${view.needs}" title="CSP missed, below 8 members, suspension risk or Round 2 visit overdue">Needs action · ${count}</button><input type="search" class="hdg-search" placeholder="Search clubs or cities" aria-label="Search clubs or cities" value="${esc(view.q)}"/>${more}`;
}
function hdgSortHead(page,key,label,cls='',note=''){
 const view=hdgView[page],on=view.sort===key;
 return `<div class="hdg-cell ${cls}"><button type="button" data-sort="${key}" aria-label="Sort by ${label}">${label}${on?(view.down?' ▼':' ▲'):''}${note?`<small>${note}</small>`:''}</button></div>`;
}
const hdgNameCell=(m,page)=>hdgCell('c-name','',`<a class="hdg-name" href="#club-${esc(m.number)}" data-profile="${esc(m.number)}">${esc(m.name)}</a><div class="hdg-sub">#${esc(hdgClubNo(m.number)||'—')}${page==='clubs'?`<span class="hdg-phone"> · ${esc(m.area)}</span>`:''}</div>`);
/* A place name never breaks in the middle: one line each, cut with an ellipsis only when there is no room. */
const hdgPlace=(text,cls='')=>text?`<div class="hdg-nw ${cls}" title="${esc(text)}">${esc(text)}</div>`:'';
const hdgSepShown=()=>hdgView.clubs.more||cspCalendarDate()>='2027-04-01';
function hdgHeadRow(page){
 const sep=page==='clubs'&&hdgSepShown();
 return `<div class="hdg-row hdg-th">${hdgSortHead(page,'name','Club','c-name')}${page==='clubs'?'<div class="hdg-cell">Area</div><div class="hdg-cell">Location</div>':''}${hdgSortHead(page,'members','Members','num','change since 1 Jul')}${hdgSortHead(page,'renewed','Renewed to Mar')}${sep?'<div class="hdg-cell">Renewed to Sep</div>':''}${hdgSortHead(page,'goals','DCP')}<div class="hdg-cell">CSP</div><div class="hdg-cell">Round 1</div><div class="hdg-cell">Round 2</div>${page==='clubs'?'<div class="hdg-cell"><span class="hdg-sr">Actions</span></div>':''}</div>`;
}
function hdgRow(m,page){
 const sep=page==='clubs'&&hdgSepShown();
 const place=page==='clubs'?hdgCell('c-area','',esc(m.area))+hdgCell('c-loc','',`${hdgPlace(m.city||'—')}${hdgPlace(m.region,'hdg-sub')}${hdgPlace(m.format,'hdg-sub')}`):'';
 const actions=page==='clubs'?hdgCell('c-acts','',`<button type="button" class="hdg-icon" id="hdg-edit-${esc(m.id)}" data-edit="${esc(m.id)}" aria-label="Edit ${esc(m.name)}" title="Edit">✎</button><details class="hdg-menu"><summary class="hdg-icon" aria-label="More actions for ${esc(m.name)}">⋯</summary><button type="button" data-delete="${esc(m.id)}">Delete club</button></details>`):'';
 return `<div class="hdg-row" data-club="${esc(m.number)}">${hdgNameCell(m,page)}${place}${hdgMembersCell(m)}${hdgRenewedCell(m,'renewedMar','Renewed to Mar')}${sep?hdgRenewedCell(m,'renewedSep','Renewed to Sep'):''}${hdgDcpCell(m)}${hdgCspCell(m)}${hdgVisitCell(m,1)}${hdgVisitCell(m,2)}${actions}</div>`;
}
const hdgEmpty=text=>`<div class="hdg-table"><div class="hdg-none">${esc(text)}</div></div>`;
function hdgTable(page,rows,head=''){
 return `<div class="hdg-table ${page==='area'?'area-t':'clubs-t'}${page==='clubs'&&hdgSepShown()?' with-sep':''}">${head}${hdgHeadRow(page)}${rows.map(m=>hdgRow(m,page)).join('')}</div>`;
}
function hdgDrawPage(page){
 const root=$(page==='area'?'hdgAreaPage':'hdgClubsPage');
 if(!root)return;
 if(!root.dataset.wired){root.dataset.wired='1';hdgWire(root,page);}
 const role=activeDashboardUser(),all=roleClubs().map(hdgClubRowModel),areas=roleScopedAreas();
 let area=page==='area'?hdgView.area.area:(db.ui.activeAreaFilter||'');
 if(role.role==='area-director')area=role.area;
 const view=hdgView[page],source=hdgSourceLine(all);
 root.querySelector('.hdg-head').innerHTML=`<p class="hdg-asof">Data as of ${esc(source.short)}</p>${hdgStatStrip(all)}`;
 const tools=root.querySelector('.hdg-tools'),searching=document.activeElement===tools.querySelector('.hdg-search');
 tools.innerHTML=hdgTools(page,all,areas,area);
 if(searching){const box=tools.querySelector('.hdg-search');box.focus();box.setSelectionRange(box.value.length,box.value.length);}
 hdgDrawRows(page,all,areas,area);
 root.querySelector('.hdg-foot').textContent=source.full+'.';
}
function hdgDrawRows(page,all,areas,area){
 const shown=hdgShownRows(all,page,area);
 if(page==='clubs'){$('clubTable').innerHTML=shown.length?hdgTable(page,shown):hdgEmpty(all.length?'No clubs match these filters.':'No clubs yet.');return;}
 const filtering=hdgView.area.needs||hdgView.area.q;
 const groups=areas.filter(a=>!area||a.code===area).map(a=>{
  const rows=shown.filter(r=>r.area===a.code);
  if(!rows.length&&filtering)return '';
  const head=`<div class="hdg-group"><div><span class="hdg-area">${esc(a.code)}</span><span class="hdg-meta">${a.director?`Area Director · ${esc(a.director)}`:''}</span></div>${hdgStatStrip(all.filter(r=>r.area===a.code),'in-group')}</div>`;
  return hdgTable(page,rows,head);
 }).join('');
 $('areaOverviewTable').innerHTML=groups||hdgEmpty('No clubs match these filters.');
}
function hdgWire(root,page){
 const view=hdgView[page];
 const rows=()=>{const u=activeDashboardUser();hdgDrawRows(page,roleClubs().map(hdgClubRowModel),roleScopedAreas(),u.role==='area-director'?u.area:page==='area'?view.area:(db.ui.activeAreaFilter||''));};
 root.addEventListener('input',e=>{if(e.target.classList.contains('hdg-search')){view.q=e.target.value;rows();}});
 root.addEventListener('click',e=>{
  const hit=sel=>e.target.closest(sel);
  let el;
  if((el=hit('[data-area]'))){
   if(page==='area')view.area=el.dataset.area;
   else{db.ui.activeAreaFilter=el.dataset.area;if($('clubFilterArea'))$('clubFilterArea').value=el.dataset.area;render();return;}
   hdgDrawPage(page);
  }else if(hit('[data-needs]')){view.needs=!view.needs;hdgDrawPage(page);}
  else if(hit('[data-more]')){view.more=!view.more;hdgDrawPage(page);}
  else if((el=hit('[data-sort]'))){view.down=view.sort===el.dataset.sort&&!view.down;view.sort=el.dataset.sort;rows();}
  else if((el=hit('[data-report]'))){e.preventDefault();hdgOpenVisit(el.dataset.report);}
  else if((el=hit('[data-edit]'))){editClub(el.dataset.edit);}
  else if((el=hit('[data-delete]'))){deleteClub(el.dataset.delete);}
  else if((el=hit('[data-profile]'))){e.preventDefault();openClubDirectory(el.dataset.profile);}
  else if(!hit('button,a,summary,details,input')&&(el=hit('.hdg-row[data-club]'))){openClubDirectory(el.dataset.club);}
 });
}
/* The report list is on the Area page. Area Directors do not have that page, so they read the report in a dialog. */
function hdgOpenVisit(id){
 if(activeDashboardUser().role==='area-director'){hdgShowReport(id);return;}
 if(location.hash!=='#area-overview')location.hash='#area-overview';
 const show=tries=>{
  const report=[...document.querySelectorAll('#reportTable details.ad-visit-report-disclosure')].find(d=>d.dataset.v730Report===id);
  if(report&&report.offsetParent){setTimeout(()=>v730Open(id),60);return;}
  if(tries)setTimeout(()=>show(tries-1),100);
 };
 show(20);
}
function hdgShowReport(id){
 const r=roleScopedReports().find(x=>x.id===id);
 if(!r)return;
 let d=$('hdgReportDialog');
 if(!d){d=document.createElement('dialog');d.id='hdgReportDialog';document.body.appendChild(d);d.addEventListener('click',e=>{if(e.target===d||e.target.closest('.hdg-close'))d.close();});}
 d.innerHTML=`<div class="hdg-report"><header><div><h3>${esc(r.clubName||'Club visit')}</h3><p>Round ${esc(r.round||1)} visit · ${esc(prettyDate(r.date))}</p></div>${v730SummaryBadge(r)}<button type="button" class="hdg-close" aria-label="Close report">×</button></header>${v730Warning(r)}${v730Scores(r)}${v730Notes(r)}</div>`;
 if(!d.open)d.showModal();
}
function renderClubTable(){
 if(!$('clubTable'))return;
 db.ui.activeHealthFilter='';db.ui.activeRiskFilter='';
 hdgDrawPage('clubs');
}
