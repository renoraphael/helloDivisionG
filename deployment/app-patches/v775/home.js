// My Area uses the enclosing Area Directors view's roleClubs, facts and goal states.
(function(){
 const root=$('ad-home'),top=$('hdgTop');
 if(!root||!top)return;
 const bar=document.createElement('div');
 bar.id='homeTools775';bar.hidden=true;
 top.insertBefore(bar,top.querySelector('.hs-controls'));
 Object.assign(ICON,{
  search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18M8 15h3"/>',
  meeting:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  trophy:'<path d="M6 4h12v5a6 6 0 1 1-12 0zM6 6H2q0 7 5 6m11-6h4q0 7-5 6m-5 3v5m-4 0h8"/>'
 });
 let chosen='',current='';
 const button=(key,label,action,primary=false)=>ico(key,label,`data-home="${action}" title="${H(label)}"`,primary?'ds-pri':'ds-quiet');
 const tag=(word,tone='')=>`<span class="maTag ${tone}">${H(word)}</span>`;
 const sign=n=>n>0?'+'+n:String(n);
 const date=d=>d?hdgDayMonth(d):'';
 const tile=(key,type)=>`<span class="maTile" style="--ink:var(--ds-tint-${type})">${svg(key)}</span>`;
 const matching=(r,c)=>!!r.clubNumber&&bare(r.clubNumber)===bare(c.number);
 function president(c){
  const o=(db.officerRecords||[]).find(r=>matching(r,c)&&!officerIsPast(r)&&canonicalExcoRole(r.role)==='Club President');
  if(!o)return '';
  const matches=activeMembers().filter(m=>matching(m,c)&&(o.memberId?String(o.memberId)===String(m.memberId):o.name&&normalized(o.name)===normalized(m.name)));
  const phone=o.phone||(matches.length===1&&matches[0].phone)||'';
  const digits=String(phone).replace(/[\s()+.-]/g,'').replace(/^0/,'62');
  return /^[1-9]\d{7,14}$/.test(digits)?digits:'';
 }
 function sinceVisit(f){
  const r=roleScopedReports().filter(r=>r.area===f.area&&r.type==='clubVisit'&&
   (matching(r,f.c)||(r.clubId&&r.clubId===f.id))&&['Completed','Submitted'].includes(r.status)&&r.date&&r.date<=today())
   .sort((a,b)=>b.date.localeCompare(a.date))[0];
  if(!r)return '';
  // Imported evaluations do not necessarily include a membership or DCP snapshot.
  const changes=[];
  for(const [key,now,label] of [['memberCount',f.m.members,'members'],['dcpGoals',f.m.goals,'goals']]){
   if(r[key]!=null&&r[key]!==''&&Number.isFinite(+r[key]))changes.push(sign(now-r[key])+' '+label);
  }
  if(!changes.length){
   const joined=activeMembers().filter(m=>matching(m,f.c)&&m.clubJoinDate&&Date.parse(m.clubJoinDate)>Date.parse(r.date)&&Date.parse(m.clubJoinDate)<=Date.parse(today())).length;
   if(joined)changes.push(plural(joined,'member')+' joined');
   const meetings=(db.database?.meetingAgendaRecords||[]).filter(m=>matching(m,f.c)&&m.meetingDate>r.date&&m.meetingDate<today()).length;
   if(meetings)changes.push(plural(meetings,'meeting')+' recorded');
  }
  return `<small>Since your visit on ${H(date(r.date))} · ${H(changes.join(', ')||'No recorded changes')}</small>`;
 }
 function nextMeeting(c){
  const dates=(db.database?.meetingAgendaRecords||[]).filter(m=>matching(m,c)&&!m.cancelled).map(m=>m.meetingDate);
  dates.push(agendaNextMeetingDateForClub(c));
  return dates.filter(d=>d&&d>=today()).sort()[0]||'';
 }
 function goals(list){
  return ['paid','csp','r1','r2'].map((k,i)=>{
   const n=countOf(list,k),left=list.length-n,late=list.filter(f=>f[k]==='late').length;
   const due=i>1?hdgDeadlines()['visitR'+(i-1)]:'';
   const caption=!list.length?'No clubs':!left?'Complete':late?late+' late':due?'By '+date(due):left+(i?' missing':' unpaid');
   const blocks=list.map(f=>{
    const state=GOALS[k][3](f)?'done':(f[k]==='draft'||(k==='csp'&&f.csp.state==='unverified'))?'close':'needed';
    return `<i class="${state}" title="${H(f.name+' · '+state)}"></i>`;
   }).join('');
   return `<div><b>${tile(GOALS[k][1],['dashboard','tasks','visits','events'][i])}${['Dues paid','Success Plans','Round 1 visits','Round 2 visits'][i]}</b><strong>${n}</strong> / ${list.length}<div class="maBlocks">${blocks}</div>${tag(caption,!list.length?'':!left?'maGood':late||!i?'maBad':due?'':'maWarn')}</div>`;
  }).join('');
 }
 function agenda(list,user){
  const rows=[],dl=hdgDeadlines();
  const add=(d,title,info,key,type,action,label)=>rows.push({d,title,info,key,type,action,label});
  for(const f of list){
   for(const r of [1,2]){
    if(f['r'+r]==='done'||(r===2&&today()<dl.visitR2Start))continue;
    const d=dl['visitR'+r];
    add(d,`Round ${r} visit · ${f.name}`,(d<today()?'Was due ':'Due ')+date(d)+(f.next?' · next meeting '+date(f.next):''),'pin','visits','visit'+r+':'+encodeURIComponent(f.number),'Open visit report');
   }
   if(f.next)add(f.next,f.name+' · meeting',date(f.next)+' · '+clubTimezoneInfo(f.c).alias,'meeting','events','club-meetings','Open Meetings');
  }
  if(user){
   for(const t of visibleTasksForUser(user).filter(t=>t.assignedUser===user.id&&!t.completed&&!t.dismissed&&(!t.area||t.area===current))){
    if(t.clubNumber&&!list.some(f=>matching(t,f.c)))continue;
    add(t.dueDate||'',t.title,t.notes||t.detail||'Assigned task','clip','tasks','tasks','Open Tasks');
   }
   for(const [set,key,type,target] of [[roleScopedTlis(user),'bulb','tli','tli'],[roleScopedContests(user),'trophy','contests','contests']]){
    for(const e of set)if(e.date>=today()&&!['Completed','Cancelled'].includes(e.status))
     add(e.date,e.name||e.title||target,[date(e.date),e.venue||e.city||'Venue to confirm'].join(' · '),key,type,target,'Open '+target);
   }
  }
  rows.sort((a,b)=>(a.d||'9999').localeCompare(b.d||'9999'));
  const group=r=>!r.d?1:r.d<today()?0:daysTo(r.d)<7?1:2;
  return ['Late','This week','Coming up'].map((title,i)=>{
   const items=rows.filter(r=>group(r)===i);
   return !items.length?'':`<h4 class="${i?'':'maBad'}">${title}</h4>`+items.map(r=>`<div class="maRow ${i?'':'maLate'}">${tile(r.key,r.type)}<div class="maCopy"><b>${H(r.title)}</b><small>${H(r.info)}</small></div>${tag(i?date(r.d)||'Open':plural(-daysTo(r.d),'day')+' late',i?'':'maBad')}${button('open',r.label,r.action)}</div>`).join('');
  }).join('')||'<p>No upcoming items.</p>';
 }
 function watch(list){
  return list.map(f=>{
   const reasons=ISSUES.filter(issue=>issue[4](f)).map(issue=>issue[5](f));
   if(f.m.flag)reasons.unshift(f.m.flag.text);
   const risk=!f.paid||f.m.members<8||f.m.flag?.tone==='red';
   return {f,reasons,risk,score:(risk?100:0)+reasons.length*10-f.m.goals};
  }).filter(x=>x.reasons.length||x.risk).sort((a,b)=>b.score-a.score).slice(0,3).map(({f,reasons,risk})=>{
   const phone=president(f.c);
   return `<div class="maRow maEdge"><div class="maCopy"><b>${H(f.name)} ${tag(risk?'At risk':'Behind',risk?'maBad':'maWarn')}</b>
    <small>${H([...new Set(reasons),plural(f.m.members,'member')].join(' · '))}</small>
    <div class="maBlocks maDcp" role="img" aria-label="${f.m.goals} of 10 club goals">${Array.from({length:10},(_,i)=>`<i class="${i<f.m.goals?'done':''}"></i>`).join('')}</div></div>
    ${phone?`<a class="ds-btn ds-m ds-quiet ds-ico" target="_blank" rel="noopener noreferrer" href="https://wa.me/${phone}" title="WhatsApp the President" aria-label="WhatsApp the President of ${H(f.name)}">${svg('wa')}</a>`:''}</div>`;
  }).join('')||'<p>No clubs need follow-up.</p>';
 }
 function clubs(list){
  return list.map(f=>`<div class="maRow maEdge"><div class="maCopy"><b>${H(f.name)}</b><small>${H(plural(f.m.members,'member'))} · ${f.next?H(date(f.next)):'Meeting date pending'}</small>${sinceVisit(f)}</div>
   <div class="maRenew">${f.ren.n} / ${f.ren.base}<i><i style="width:${f.ren.base?Math.min(100,100*f.ren.n/f.ren.base):0}%"></i></i></div>${button('open','Open '+f.name,'club:'+encodeURIComponent(f.number))}</div>`).join('');
 }
 function banner(list,user){
  const h=window.hdgHealth.compute(current);
  const sum=fn=>list.reduce((s,f)=>s+fn(f),0);
  const unpaid=list.length-countOf(list,'paid'),late=sum(f=>['r1','r2'].filter(k=>f[k]==='late').length);
  const summary=[late&&plural(late,'overdue visit'),unpaid&&plural(unpaid,'club')+' with unpaid dues'].filter(Boolean);
  const zones=[...new Set(list.map(f=>clubTimezoneInfo(f.c).alias))];
  const hour=Number(new Date().toLocaleString('en-GB',{hour:'2-digit',hourCycle:'h23',timeZone:zones[0]==='WIB'?'Asia/Jakarta':'Asia/Makassar'}));
  const greet=hour<12?'morning':hour<18?'afternoon':'evening';
  const stat=(n,total,label)=>`<div><strong>${n}</strong>${total===null?'':' / '+total}<small>${H(label)}</small></div>`;
  return `<div class="maHero"><div><b class="maBadge"><span>${H(current)}</span> Area Director · ${H(zones.join(' / '))}</b>
   <h2>Good ${greet}, ${H(String(user.shortName||user.name||'Director').split(' ')[0])}</h2>
   <div>${H(summary.length?'Follow up on '+summary.join(' and ')+'.':'All due visits and club dues are up to date.')}</div>
   <div class="maStats">${stat(sum(f=>f.m.members),null,'members · '+sign(sum(f=>f.m.change))+' since July')}${stat(sum(f=>f.ren.n),sum(f=>f.ren.base),'renewed to '+renewMonth())}${stat(list.filter(f=>f.dist).length,list.length,'clubs Distinguished')}</div></div>
   <button class="maDial" type="button" aria-haspopup="dialog" aria-label="Area health, show five parts" data-home="health" style="--percent:${h.score||0}%"><strong>${h.score??'—'}</strong>Area health</button></div>
   <dialog aria-labelledby="maHealthTitle"><header><h3 id="maHealthTitle">Area ${H(current)} health · ${h.score??'—'}</h3>${button('x','Close','close')}</header>
   ${h.parts.map(p=>`<div class="maRow"><div class="maCopy"><b>${H(p.label)} · ${p.weight}%</b><small>${H(p.detail)}</small></div>${tag(p.score??'No data')}</div>`).join('')}</dialog>`;
 }
 function draw(){
  const user=activeDashboardUser(),ad=user.role==='area-director';
  bar.hidden=root.hidden||!(ad||user.role==='division-director'||user.role==='maintainer');
  document.body.classList.toggle('myArea775',!bar.hidden);
  if(bar.hidden){root.replaceChildren();bar.replaceChildren();return;}
  const codes=areaCodes();
  current=ad?user.area:codes.includes(chosen)?chosen:codes.includes('G1')?'G1':codes[0];
  const director=ad?user:Object.values(dashboardUserCatalog()).find(u=>u.area===current&&u.role==='area-director');
  const list=roleClubs().filter(c=>c.area===current).map(facts).map(f=>({...f,next:nextMeeting(f.c)}));
  const picker=ad?'':`<select aria-label="Choose Area">${codes.map(c=>`<option ${current===c?'selected':''}>${H(c)}</option>`).join('')}</select>`;
  bar.innerHTML=picker+button('search','Search everything','find')+button('file','Visit reports','reports',true)+button('target','Full Area view','area')+button('calendar','Calendar','calendar')+button('meeting','Meetings','club-meetings');
  if(!list.length){root.innerHTML='<p>No clubs in this Area.</p>';return;}
  const head=(label,note)=>`<header><h3>${label}</h3>${note}</header>`;
  root.style.setProperty('--edge',toneOf(current));
  root.innerHTML=`<div class="ma">${banner(list,user)}<div class="maGoals">${goals(list)}</div>
   <div class="maColumns"><article>${head('This week','Your visits, tasks and Area events')}${agenda(list,director)}</article>
    <div><article>${head('Clubs to watch','Most need first')}${watch(list)}</article>
    <article>${head('Your '+plural(list.length,'club'),button('open','Directory','clubs'))}${clubs(list)}<p>Renewed to ${renewMonth()} out of last term’s members.</p></article></div></div></div>`;
 }
 function handle(e){
  const btn=e.target.closest('[data-home]');if(!btn||bar.hidden)return;
  const [key,value]=btn.dataset.home.split(':');
  if(key==='find')$('hdgFindFab')?.click();
  else if(key==='health')root.querySelector('dialog').showModal();
  else if(key==='close')root.querySelector('dialog').close();
  else if(key==='reports')window.openVisitReports();
  else if(key==='area'){ui.area=readOnly()?'':current;ui.chip='all';ui.goal='';ui.sel='';location.hash='#area-overview';}
  else if(key==='calendar'){showCommunityPanel('events');location.hash='#community';}
  else if(key==='club')openClubDirectory(decodeURIComponent(value));
  else if(/^visit[12]$/.test(key))window.hdOpenVisitTask({id:'visit-r'+key.slice(-1)+':'+decodeURIComponent(value)});
  else if(['tasks','clubs','club-meetings','tli','contests'].includes(key))location.hash='#'+key;
 }
 bar.addEventListener('change',e=>{if(!readOnly()){chosen=e.target.value;draw();bar.querySelector('select')?.focus();}});
 bar.addEventListener('click',handle);
 root.addEventListener('click',handle);
 new MutationObserver(draw).observe(root,{attributes:true,attributeFilter:['hidden']});
 window.drawMyArea775=draw;
 draw();
})();
