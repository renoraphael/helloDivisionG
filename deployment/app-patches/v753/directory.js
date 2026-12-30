/* v753 Directory: Clubs, Officers and Members as one screen with a list and a details panel.
   Figures and rules come from the app's own engine, and saving stays in the app's own editors and functions. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const TABS=['clubs','officers','members'];
const NOUN={clubs:'Clubs',officers:'Officers',members:'Members'};
const S={
 clubs:{q:'',chip:'all',sort:'name',down:false,col:'',sel:'',open:false},
 officers:{q:'',chip:'all',tli1:'',tli2:'',sel:'',open:false},
 members:{q:'',chip:'active',sort:'name',club:'',cycle:'',group:false,sel:'',open:false,paths:false,fold:new Set()}
};

/* ---------- small parts ---------- */
const I={
 search:'<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
 more:'<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
 trash:'<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
 report:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
 people:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 5.5a3 3 0 0 1 0 6M18 14.5c2 .7 3 2.3 3 5.5"/>',
 club:'<path d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16M15 10h4a1 1 0 0 1 1 1v10M3 21h18M8 8h3M8 12h3M8 16h3"/>',
 back:'<path d="M19 12H5M11 6l-6 6 6 6"/>',
 prev:'<path d="m15 6-6 6 6 6"/>',next:'<path d="m9 6 6 6-6 6"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 order:'<path d="M8 4v16M8 20l-3-3M8 20l3-3M16 20V4M16 4l-3 3M16 4l3 3"/>',
 mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
 phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
 pin:'<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
 mode:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
 cal:'<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
 role:'<rect x="4" y="5" width="16" height="15" rx="2"/><circle cx="12" cy="11" r="2.5"/><path d="M8 17c.8-1.7 2.2-2.5 4-2.5s3.2.8 4 2.5M10 3h4"/>',
 path:'<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7"/>',
 check:'<path d="m5 12 4 4 10-10"/>',
 dash:'<path d="M7 12h10"/>'
};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
const attr=v=>esc(String(v==null?'':v));
const ico=(act,label,icon,more='',cls='ds-m')=>`<button type="button" class="ds-btn ${cls} ds-ico" data-act="${act}" aria-label="${attr(label)}"${more}>${svg(icon)}</button>`;
const btn=(act,label,icon,more='',cls='')=>`<button type="button" class="ds-btn ds-m ${cls}" data-act="${act}"${more}>${icon?svg(icon):''}<span>${esc(label)}</span></button>`;
const chip=(value,label,count,on,title='')=>`<button type="button" class="ds-chip" data-chip="${value}" aria-pressed="${on}"${title?` title="${attr(title)}"`:''}>${esc(label)}${count==null?'':` <b>${count}</b>`}</button>`;
const menu=(f,label,options,value)=>`<label class="hd-menu${value?' on':''}"><span class="hd-sr">${esc(label)}</span><select data-f="${f}">${options.map(([v,t])=>`<option value="${attr(v)}"${String(v)===String(value)?' selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
const pill=(text,tone,title='')=>`<span class="hd-pill ${tone?'st-'+tone:''}"${title?` title="${attr(title)}"`:''}>${esc(text)}</span>`;
const mark=(text,tone,title)=>`<span class="hd-mark ${tone?'st-'+tone:''}" title="${attr(title)}">${esc(text)}</span>`;
const fact=(icon,label,html)=>`<div class="hd-fact">${svg(icon)}<div><small>${esc(label)}</small><div>${html}</div></div></div>`;
const tile=(label,html,cls='')=>`<section class="hd-tile ${cls}"><h4>${esc(label)}</h4>${html}</section>`;
const bar=(value,tone='')=>`<div class="hd-bar ${tone?'st-'+tone:''}" aria-hidden="true"><i style="width:${Math.max(0,Math.min(100,value))}%"></i></div>`;
const initials=s=>String(s||'?').replace(/^\s*(DTM|TM)\s+/i,'').split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase()||'?';
const plural=(k,word)=>`${k} ${word}${k===1?'':'s'}`;
const monthYear=iso=>{const m=String(iso||'').match(/^(\d{4})-(\d{2})/);return m?['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+m[2]-1]+' '+m[1]:'';};
const shortMonthYear=iso=>monthYear(iso).replace(/ 20(\d\d)$/,' $1');

/* ---------- roles and scope ---------- */
const user=()=>activeDashboardUser();
const simple=()=>document.body.classList.contains('ad-simple');
const tabAllowed=t=>t==='clubs'||(t==='officers'?!(simple()&&document.body.classList.contains('user-evans')):!simple());
const area=()=>user().role==='area-director'?user().area:(db.ui.activeAreaFilter||'');
const clubOfNo=no=>(db.clubs||[]).find(c=>normalized(c.number)===normalized(no));
const sameNo=(a,b)=>String(a||'').replace(/^0+/,'')===String(b||'').replace(/^0+/,'');
function brand(c){
 let b=null;try{b=calendarClubBrand(c.number);}catch(_){}
 return {name:(b&&b.shortName)||String(c.name||'Club').replace(/\s*\btoastmasters( club)?\b/ig,'').trim()||String(c.name||'Club'),
  colour:b&&b.known&&/^[0-9a-f]{6}$/i.test(b.fill)?'#'+b.fill:''};
}
const dot=c=>{const colour=c?brand(c).colour:'';return `<i class="hd-dot"${colour?` style="background:${colour}"`:''} aria-hidden="true"></i>`;};

/* ---------- renewal colours: green before the paid-through month, yellow in it and the next, red after ---------- */
function rowState(m){
 if(m.active===false)return 'bad';
 const r=String(m.renewThrough||'').match(/^(\d{4})-(\d{2})/);if(!r)return 'good';
 const now=new Date(),month=now.getFullYear()*12+now.getMonth(),through=+r[1]*12+(+r[2]-1);
 return month<through?'good':month<=through+1?'soon':'bad';
}
const STATE_WORD={good:'Paid',soon:'Due now',bad:'Lapsed'};

/* ================= Clubs ================= */
function clubData(){
 const all=roleClubs().map(hdgClubRowModel),a=area();
 return {all,scoped:all.filter(r=>!a||r.area===a)};
}
const prospects=()=>(db.prospects||[]).filter(p=>(user().role!=='area-director'||p.area===user().area)&&(!area()||p.area===area()));
function clubWarn(r){return r.flag?`<em class="st-${r.flag.tone==='red'?'bad':'warn'}" title="${attr(r.flag.title||'')}">${esc(r.flag.text==='At risk'?'at risk':'below 8')}</em>`:'';}
function visitMark(r){
 const round=cspCalendarDate()>=hdgDeadlines().visitR2Start?2:1,v=round===1?r.r1:r.r2;
 const tone=v.state==='report'||v.state==='noreport'?'good':v.state==='overdue'?'bad':v.state==='month'?'soon':'';
 return mark('R'+round,tone,`Round ${round} visit: ${v.state==='report'?v.rating||'visited':v.state==='noreport'?'visited, no report':v.state==='overdue'?'overdue':'due by '+(round===1?'November':'May')}`);
}
function cspMark(r){
 const s=r.csp.state;
 return mark('CSP',s==='credited'?'good':s==='missed'?'bad':s==='pending'?'soon':'',`${r.csp.label} · deadline ${prettyDate(r.csp.deadline)}`);
}
function clubSub(r){
 const col=S.clubs.col||(S.clubs.sort==='renewed'?'mar':'');
 if(col==='mar')return `Renewed to Mar ${r.renewedMar.n} of ${r.renewedMar.base} · ${r.renewedMar.pct}%`;
 if(col==='sep')return `Renewed to Sep ${r.renewedSep.n} of ${r.renewedSep.base} · ${r.renewedSep.pct}%`;
 if(col==='dcp')return r.outlook;
 if(col==='r2')return r.r2.state==='report'?`Round 2: ${r.r2.word}`:r.r2.state==='noreport'?'Round 2: visited':r.r2.state==='overdue'?'Round 2 overdue':'Round 2 due by May';
 if(col==='place')return [r.city,r.region,r.format].filter(Boolean).join(' · ')||'—';
 return [r.area,isOnline(r.club)?'Online':r.city,plural(r.members,'member')].filter(Boolean).join(' · ');
}
const isOnline=c=>(publicClubProfile(c).meetingMode||c.mode)==='Online only'||/^online/i.test(String(c.mode||''));
function clubsList(){
 const st=S.clubs,data=clubData(),q=normalized(st.q),needs=data.scoped.filter(r=>r.needsAction).length,pro=prospects();
 /* an old #growth link means the pipeline */
 if(window.hdGrowth){window.hdGrowth=false;st.chip='prospects';}
 if(simple()&&st.chip==='prospects')st.chip='all';
 let chips=chip('all','All',data.scoped.length,st.chip==='all')+chip('needs','Needs action',needs,st.chip==='needs','CSP missed, below 8 members, suspension risk or Round 2 visit overdue');
 if(!simple())chips+=chip('prospects','Prospects',pro.length,st.chip==='prospects','Potential new clubs and the growth pipeline');
 if(st.chip==='prospects'){
  const rows=pro.filter(p=>!q||normalized([p.name,p.city,p.island,p.area,p.lead].join(' ')).includes(q))
   .map(p=>({id:p.id,p,html:`<i class="hd-dot hd-dot-open" aria-hidden="true"></i><span class="hd-t"><b>${esc(p.name)}</b><small>${esc([p.area,p.city,p.stage].filter(Boolean).join(' · '))}</small></span>`}));
  return {chips,menus:'',rows,add:ico('add-prospect','Add a potential new club','plus','','ds-pri ds-l'),empty:pro.length?'No prospects match the search.':'No prospects yet.',foot:''};
 }
 const sorters=hdgSorters,shown=data.scoped.filter(r=>(st.chip!=='needs'||r.needsAction)&&(!q||normalized([r.name,r.city,r.region,hdgClubNo(r.number),r.area].join(' ')).includes(q)))
  .sort((a,b)=>(sorters[st.sort](a,b)||sorters.name(a,b))*(st.down?-1:1));
 const rows=shown.map(r=>({id:r.id,r,html:`${dot(r.club)}<span class="hd-t"><b>${esc(r.name)}</b><small>${esc(clubSub(r))} ${clubWarn(r)}</small></span><span class="hd-marks">${mark('DCP '+r.goals,r.level?'good':r.group==='out'?'bad':'',r.outlook)}${cspMark(r)}${visitMark(r)}</span>`}));
 const menus=menu('sort','Sort by',[['name','Sort: Name'],['members','Sort: Members'],['renewed','Sort: Renewed'],['goals','Sort: DCP']],st.sort)
  +ico('order','Reverse the order','order',` aria-pressed="${st.down}"`,'ds-m ds-quiet')
  +menu('col','Extra column shown on each row',[['','Columns'],['mar','Renewed to Mar'],['sep','Renewed to Sep'],['dcp','What DCP needs'],['r2','Round 2 visit'],['place','Location and format']],st.col);
 /* a club record is added by hand only when the Toastmasters club list does not have it yet */
 const add=simple()||user().role==='area-director'?'':ico('add-club','Add a club','plus','','ds-pri ds-l');
 return {chips,menus,rows,add,empty:data.all.length?'No clubs match these filters.':'No clubs yet.',foot:esc(hdgSourceLine(data.all).full)+'.'};
}
function clubsSummary(){
 const data=clubData(),tone={green:'good',amber:'warn',red:'bad',blue:''};
 const word={'Paid clubs':'paid','CSP':'CSP','Round 1 visits':'Round 1 visits','Round 2 visits':'Round 2 visits','Renewed to Mar':'renewed to Mar','Distinguished':'Distinguished'};
 return hdgClubStats(data.scoped).map(s=>`<span title="${attr(s.label+': '+s.note)}"><b class="${tone[s.tone]?'st-'+tone[s.tone]:''}">${esc(s.value)}</b> ${word[s.label]||esc(s.label)}</span>`).join('');
}
function officersOf(c,past=false){
 return (db.officerRecords||[]).filter(o=>sameNo(o.clubNumber,c.number)&&(past||!officerIsPast(o)))
  .sort((a,b)=>excoPositionRank(a.role)-excoPositionRank(b.role)||String(a.name||'').localeCompare(String(b.name||'')));
}
function avatars(list){
 if(!list.length)return '<span class="hd-muted">No officers recorded</span>';
 const me=normalized(user().name||''),shown=list.length>4?3:list.length;
 return `<button type="button" class="hd-stack" data-act="to-officers" aria-label="${attr(plural(list.length,'officer')+': show the list')}">`
  +list.slice(0,shown).map(o=>`<i class="hd-av${me&&normalized(o.name)===me?' me':''}" title="${attr(o.name)}">${esc(initials(o.name))}</i>`).join('')
  +(list.length>shown?`<i class="hd-av">+${list.length-shown}</i>`:'')+`<span>${plural(list.length,'officer')}</span></button>`;
}
function visitTile(r){
 const done=[r.r1,r.r2].filter(v=>v.state==='report'||v.state==='noreport').length;
 const line=(v,round)=>{
  if(v.state==='report')return `<button type="button" class="hd-link" data-act="report" data-id="${attr(v.id)}">R${round} ${esc(v.word)}${v.date?' · '+esc(hdgDayMonth(v.date)):''}</button>`;
  if(v.state==='noreport')return `<small>R${round} visited, no report</small>`;
  if(v.state==='overdue')return `<small class="st-bad">R${round} overdue</small>`;
  return `<small class="${v.state==='month'?'st-warn':''}">R${round} due by ${round===1?'Nov':'May'}</small>`;
 };
 const second=r.move?`<span class="st-${r.move==='down'?'bad':'good'}" title="Compared with Round 1">${r.move==='up'?'↑':r.move==='down'?'↓':'→'}</span>`:'';
 return tile('AD visits',`<strong class="hd-big">${done}/2</strong> ${second}<div class="hd-lines">${line(r.r1,1)}${line(r.r2,2)}</div>`,done===2?'t-good':'');
}
function clubPanel(r){
 const c=r.club,b=brand(c),p=publicClubProfile(c),charter=c.charteredOn||c.charterDate||p.charterDate;
 const risk=isSuspensionRisk(c),recovery=!risk&&suspensionAssessment(c).recoveryNeeded;
 const standing=risk?pill('Suspension risk','bad',suspensionAssessment(c).reason||''):recovery?pill('Recovery','warn'):pill('Good standing','good');
 const venue=clubVenueParts(c,p),online=isOnline(c);
 const link=String(p.onlineLinkText||p.meetingLink||venue.detail||'');
 const mode=online?`Online${link?/^https?:\/\//i.test(link)?` · <a href="${attr(link)}" target="_blank" rel="noopener">Meeting link</a>`:' · '+esc(link):''}`:esc(c.mode||p.meetingMode||'—');
 const csp=r.csp.state;
 const need=r.level?`${esc(r.level)} now`:esc(r.outlook);
 const roster=(db.memberRecords||[]).filter(m=>sameNo(m.clubNumber,c.number)&&m.active!==false);
 const n3={good:0,soon:0,bad:0};roster.forEach(m=>n3[rowState(m)]++);
 const list=officersOf(c),reports=[r.r2,r.r1].find(v=>v.state==='report');
 const change=r.change>0?`+${r.change}`:r.change<0?`−${-r.change}`:'±0';
 return `<header class="hd-ph">
   <span class="hd-tile-ic"${b.colour?` style="background:${b.colour}"`:''} aria-hidden="true">${esc(initials(b.name))}</span>
   <div class="hd-who"><h2>${esc(r.name)}</h2><p>Club ${esc(hdgClubNo(r.number)||'—')}${charter?' · chartered '+esc(String(charter).slice(0,4)):''}</p></div>
   ${standing}${ico('edit-club','Edit club','edit',` data-id="${attr(c.id)}"`)}
   <span class="hd-pop-host">${ico('menu','More','more')}<span class="hd-pop" hidden>${btn('del-club','Delete club','trash',` data-id="${attr(c.id)}"`,'ds-danger')}</span></span>
  </header>
  <div class="hd-facts">
   ${fact('pin','Area',esc(r.area||'Unassigned'))}
   ${fact('cal','Meets',esc(p.meetingSchedule||'Not listed'))}
   ${fact('mode','Mode',mode)}
   ${fact('people','Members',`${r.members} <span class="${r.change>0?'st-good':r.change<0?'st-bad':''}">(${change} since 1 Jul)</span>`)}
  </div>
  <div class="hd-tiles">
   ${tile('DCP goals',`<strong class="hd-big">${r.goals}/10</strong>${bar(r.goals*10,r.level?'good':r.group==='out'?'bad':'')}<div class="hd-lines"><small>${need}</small></div>`)}
   ${tile('CSP',`<strong class="hd-big ${csp==='credited'?'st-good':csp==='missed'?'st-bad':csp==='pending'?'st-warn':''}">${csp==='credited'?'Done':csp==='missed'?'Missed':csp==='pending'?'Due '+esc(hdgDayMonth(r.csp.deadline)):'Unverified'}</strong><div class="hd-lines"><small>${esc(r.csp.label)}</small></div>`,csp==='credited'?'t-good':csp==='missed'?'t-bad':'')}
   ${visitTile(r)}
  </div>
  <section class="hd-renew"><h4>Renewed to Mar 2027 <b>${r.renewedMar.n}/${r.renewedMar.base}</b></h4>${bar(r.renewedMar.pct,r.renewedMar.pct>=90?'good':'')}
   <div class="hd-pills">${pill(n3.good+' paid','good')}${pill(n3.soon+' due now','soon')}${pill(n3.bad+' lapsed','bad')}<span class="hd-muted">Sep 2027: ${r.renewedSep.n}/${r.renewedSep.base} · Oct dues ${r.paid?'paid':'not paid'}</span></div></section>
  <div class="hd-acts">${avatars(list)}<span class="hd-grow"></span>
   ${reports?ico('report','Open the visit report','report',` data-id="${attr(reports.id)}"`):''}
   ${tabAllowed('members')?btn('to-members','Members','people',` data-no="${attr(c.number)}"`):''}
   ${btn('open-club','Open club','club',` data-no="${attr(c.number)}"`,'ds-pri')}
  </div>`;
}
function prospectPanel(p){
 return `<header class="hd-ph"><span class="hd-tile-ic" aria-hidden="true">${esc(initials(p.name))}</span>
   <div class="hd-who"><h2>${esc(p.name)}</h2><p>Potential new club</p></div>${pill(p.stage||'No stage',p.stage==='Demo meeting'?'good':p.stage==='Planning'?'warn':'')}
   <span class="hd-pop-host">${ico('menu','More','more')}<span class="hd-pop" hidden>${btn('del-prospect','Delete prospect','trash',` data-id="${attr(p.id)}"`,'ds-danger')}</span></span></header>
  <div class="hd-facts">${fact('pin','Area',esc(p.area||'To be decided'))}${fact('mode','Location and format',esc([p.city,p.island,p.mode].filter(Boolean).join(' · ')||'To be decided'))}
   ${fact('role','PIC / lead',esc(p.lead||'—'))}${fact('cal','Target charter date',esc(p.date?prettyDate(p.date):'—'))}</div>
  <div class="hd-tiles two">${tile('Next action',`<p>${esc(p.notes||'—')}</p>`)}${tile('Estimated members',`<strong class="hd-big">${n(p.members)}</strong>`)}</div>`;
}

/* ================= Officers ================= */
const TLI_MENU=(f,label)=>menu(f,label,[['',label+': all'],['yes',label+': attended'],['no',label+': did not'],['unknown',label+': unknown']],S.officers[f]);
function officerScope(){
 const a=area(),u=user();
 return (db.officerRecords||[]).filter(o=>{const c=clubOfNo(o.clubNumber),ar=o.area||c?.area||'Unassigned';return (u.role!=='area-director'||ar===u.area)&&(!a||ar===a);});
}
function officerClubs(){
 cleanupExcoPlaceholdersV365(false);
 const st=S.officers,a=area(),scope=officerScope();
 return roleClubs().filter(c=>!a||c.area===a)
  .sort((x,y)=>String(x.area||'').localeCompare(String(y.area||''))||String(x.name||'').localeCompare(String(y.name||'')))
  .map(c=>{
   const every=scope.filter(o=>sameNo(o.clubNumber,c.number)),current=every.filter(o=>!officerIsPast(o)),att=officerAttendanceV617(c.number);
   const rows=(st.chip==='past'?every:current).filter(o=>tliFilterMatch(tliOfficerRoundCredit(o,'tli1'),st.tli1)&&tliFilterMatch(tliOfficerRoundCredit(o,'tli2'),st.tli2))
    .sort((x,y)=>officerIsPast(x)-officerIsPast(y)||excoPositionRank(x.role)-excoPositionRank(y.role)||String(x.name||'').localeCompare(String(y.name||'')));
   return {id:c.id,c,every,current,rows,att,president:current.some(o=>excoPositionRank(o.role)===1),past:every.length-current.length,missing:!att.qualify1||!att.qualify2};
  });
}
function officersList(){
 const st=S.officers,clubs=officerClubs(),q=normalized(st.q),ro=simple();
 if(ro){st.tli1=st.tli2='';if(st.chip==='past')st.chip='all';}
 let chips=chip('all','All',clubs.length,st.chip==='all')+chip('missing','TLI missing',clubs.filter(x=>x.missing).length,st.chip==='missing',`Clubs with fewer than ${TLI_QUALIFY_PEOPLE_V617} officer roles trained in TLI 1 or TLI 2`);
 if(!ro)chips+=chip('past','Past Exco',null,st.chip==='past','Include officers whose term has ended');
 const shown=clubs.filter(x=>{
  if(st.chip==='missing'&&!x.missing)return false;
  if(st.chip==='past'&&!x.past)return false;
  if((st.tli1||st.tli2)&&!x.rows.length)return false;
  return !q||normalized(x.c.name+' '+x.rows.map(o=>o.name).join(' ')).includes(q);
 });
 const score=(x,k,label)=>mark(`${label} ${attendance(x.att,k)}`,x.att[k==='tli1'?'qualify1':'qualify2']?'good':x.att[k]?'soon':'',`${label}: ${x.att[k]} officer roles trained; ${TLI_QUALIFY_PEOPLE_V617} qualify the club`);
 const rows=shown.map(x=>({id:x.id,x,html:`${dot(x.c)}<span class="hd-t"><b>${esc(x.c.name)}</b><small>${esc(x.c.area||'Unassigned')} · ${plural(x.current.length,'officer')}${q&&!normalized(x.c.name).includes(q)?' · '+esc(x.rows.filter(o=>normalized(o.name).includes(q)).map(o=>o.name).join(', ')):''} ${x.president?'':'<em class="st-bad">no President</em>'}</small></span><span class="hd-marks">${score(x,'tli1','TLI1')}${score(x,'tli2','TLI2')}</span>`}));
 return {chips,menus:ro?'':TLI_MENU('tli1','TLI 1')+TLI_MENU('tli2','TLI 2'),rows,add:ro?'':ico('add-officer','Add an officer','plus','','ds-pri ds-l'),empty:'No clubs match these filters.',foot:''};
}
function officersSummary(){
 const scope=officerScope(),current=scope.filter(o=>!officerIsPast(o)),past=scope.length-current.length;
 const attended=f=>current.filter(o=>tliOfficerRoundCredit(o,f)===true).length;
 return `<span><b>${current.length}</b> current officers</span><span><b>${attended('tli1')}</b> TLI 1 attended</span><span><b>${attended('tli2')}</b> TLI 2 attended</span><span class="hd-muted">${past} past-term ${S.officers.chip==='past'?'shown':'hidden'}</span>`;
}
/* a qualified club shows a tick; otherwise how many of the needed roles are trained */
const attendance=(att,k)=>att[k==='tli1'?'qualify1':'qualify2']?`${att[k]} ✓`:`${att[k]}/${TLI_QUALIFY_PEOPLE_V617}`;
const dates=v=>String(v||'').replace(/\d{4}-\d{2}-\d{2}/g,d=>prettyDate(d));
/* one short mark per round: the column heading says which round, so the mark only says what happened */
function tliChip(o,field,label){
 const v=tliOfficerRoundCredit(o,field),credit=v===true&&o[field]!==true;
 const text=v===true?'Attended':v===false?'Missed':'Not yet';
 const inner=`${svg(v===true?'check':v===false?'close':'dash')}<span>${text}</span>`;
 if(credit)return `<span class="hd-tli st-good" role="img" aria-label="${label}: ${text}" title="${label}: ${text}. Edit this credit in supplementary session attendance">${inner}</span>`;
 return `<button type="button" class="hd-tli ${v===true?'st-good':v===false?'st-bad':'st-soon'}" data-act="tli" data-id="${attr(o.id)}" data-field="${field}" aria-label="${attr(o.name)}, ${label}: ${text}. Click to change" title="${label}: ${text}. Click to change">${inner}</button>`;
}
function officerPanel(x){
 const c=x.c,b=brand(c),ro=simple();
 const terms={};x.current.forEach(o=>{if(o.term)terms[o.term]=(terms[o.term]||0)+1;});
 const term=Object.keys(terms).sort((p,q)=>terms[q]-terms[p])[0]||'';
 const me=normalized(user().name||'');
 const score=(k,label)=>pill(`${label} ${attendance(x.att,k)}`,x.att[k==='tli1'?'qualify1':'qualify2']?'good':'soon');
 return `<header class="hd-ph"><span class="hd-tile-ic"${b.colour?` style="background:${b.colour}"`:''} aria-hidden="true">${esc(initials(b.name))}</span>
   <div class="hd-who"><h2>${esc(c.name)} Exco</h2><p>${esc(c.area||'Unassigned')}${term?' · term '+esc(dates(term)):''}</p></div><span class="hd-scores">${score('tli1','TLI 1')}${score('tli2','TLI 2')}</span></header>
  <div class="hd-officers">${x.rows.length?'<div class="hd-or hd-orh" aria-hidden="true"><span></span><span>Officer</span><span>TLI 1</span><span>TLI 2</span><span></span></div>'+x.rows.map(o=>`<div class="hd-or${officerIsPast(o)?' past':''}">
    <i class="hd-av${me&&normalized(o.name)===me?' me':''}" aria-hidden="true">${esc(initials(o.name))}</i>
    <span class="hd-t" title="${attr([o.name,excoPositionLabel(o.role),o.contact].filter(Boolean).join(' · '))}"><b>${esc(o.name)}${officerIsPast(o)?' <em class="hd-pill">Past</em>':''}</b><small>${esc([excoPositionLabel(o.role),o.contact,o.term&&o.term!==term?dates(o.term):''].filter(Boolean).join(' · '))}</small></span>
    ${tliChip(o,'tli1','TLI 1')}${tliChip(o,'tli2','TLI 2')}
    <span class="hd-rowacts">${ico('edit-officer','Edit '+o.name,'edit',` data-id="${attr(o.id)}"`,'ds-s')}<span class="hd-pop-host">${ico('menu','More for '+o.name,'more','','ds-s ds-quiet')}<span class="hd-pop" hidden>${btn('del-officer','Delete officer','trash',` data-id="${attr(o.id)}"`,'ds-danger')}</span></span></span>
   </div>`).join(''):'<p class="hd-muted">No officer records match the current filters.</p>'}</div>
  <div class="hd-acts"><span class="hd-muted">Click a TLI chip to change it</span><span class="hd-grow"></span>${btn('open-club','Open club','club',` data-no="${attr(c.number)}"`)}${ro?'':btn('add-officer','Add officer','plus',` data-no="${attr(c.number)}"`,'ds-pri')}</div>`;
}

/* ================= Members ================= */
const memberArea=m=>clubOfNo(m.clubNumber)?.area||m.area||'Unassigned';
function memberRecords(){const u=user();return (db.memberRecords||[]).filter(m=>u.role!=='area-director'||memberArea(m)===u.area);}
const personId=m=>String(m.memberId||'').trim()?'id:'+normalized(m.memberId):'n:'+normalized(m.name||'');
/* one row per person; their memberships, the main record and the best renewal colour */
function people(){
 const a=area(),map=new Map();
 memberRecords().forEach(m=>{const k=personId(m);if(k==='n:')return;if(!map.has(k))map.set(k,[]);map.get(k).push(m);});
 const out=[];
 map.forEach((rows,id)=>{
  const inArea=rows.filter(m=>!a||memberArea(m)===a);if(!inArea.length)return;
  const lib=window.hdMemberRows,joined=lib?lib.visible(lib.identity(rows[0])):rows;
  const mine=joined.length?joined:rows,main=(lib&&lib.canonical(mine))||mine[0];
  const states=mine.map(rowState),state=states.includes('good')?'good':states.includes('soon')?'soon':'bad';
  out.push({id,rows:mine,all:rows,main,state,name:db.database?.memberIdentityAliases?.[memberIdentityKeyFromRecord(main)]?.canonicalName||main.name||'Member'});
 });
 return out;
}
const clubShort=m=>{const c=clubOfNo(m.clubNumber);return c?brand(c).name:(m.clubName||'Unknown club');};
function personSub(p){
 const current=p.rows.filter(m=>m.active!==false);
 if(current.length>1)return `${current.length} clubs`;
 const m=current[0]||p.main,when=shortMonthYear(m.renewThrough);
 return clubShort(m)+(m.active===false?(m.lapsedAfterSep2026?' · not renewed':' · past member'):when?' · paid to '+when:'');
}
function searchText(p){
 return normalized(p.rows.map(m=>(m.name||'')+' '+memberChineseIdentityTerms(m).join(' ')+' '+memberNicknames(m).join(' ')+' '+memberPathway(m)+' '+(m.memberId||'')).join(' ')+' '+p.name);
}
function memberSort(x,y){
 const s=S.members.sort,by=(a,b)=>String(a||'').localeCompare(String(b||''));
 if(s==='join')return by(x.main.clubJoinDate,y.main.clubJoinDate)||by(x.name,y.name);
 if(s==='renew')return by(x.main.renewThrough,y.main.renewThrough)||by(x.name,y.name);
 if(s==='id')return by(x.main.memberId,y.main.memberId)||by(x.name,y.name);
 if(s==='status')return ['bad','soon','good'].indexOf(x.state)-['bad','soon','good'].indexOf(y.state)||by(x.name,y.name);
 return by(x.name,y.name);
}
const personRow=p=>({id:p.id,p,html:`<i class="hd-av" aria-hidden="true">${esc(initials(memberPrimaryNickname(p.main)||p.name))}</i><span class="hd-t"><b>${esc(p.name)}</b><small>${esc(personSub(p))}</small></span><i class="hd-state st-${p.state}" role="img" aria-label="${STATE_WORD[p.state]}" title="${STATE_WORD[p.state]}"></i>`});
function membersList(){
 const st=S.members,q=normalized(st.q),a=area();
 const clubs=roleClubs().filter(c=>!a||c.area===a).sort((x,y)=>String(x.name||'').localeCompare(String(y.name||'')));
 if(st.club&&!clubs.some(c=>c.id===st.club))st.club='';
 const base=people().filter(p=>{
  const rows=p.rows.filter(m=>(!st.club||clubOfNo(m.clubNumber)?.id===st.club)&&(!st.cycle||(st.cycle==='3'?n(m.renewalCycle)>=3:n(m.renewalCycle)===n(st.cycle))));
  return rows.length&&(!q||searchText(p).includes(q));
 });
 const count={all:base.length,active:base.filter(p=>p.state!=='bad').length,lapsed:base.filter(p=>p.state==='bad').length};
 const shown=base.filter(p=>st.chip==='all'||(st.chip==='lapsed')===(p.state==='bad')).sort(memberSort);
 const chips=chip('all','All',count.all,st.chip==='all')+chip('active','Active',count.active,st.chip==='active','Paid, or due in this month or the next')+chip('lapsed','Lapsed',count.lapsed,st.chip==='lapsed');
 const menus=menu('club','Club',[['','Club: all'],...clubs.map(c=>[c.id,brand(c).name])],st.club)
  +menu('cycle','Renewal cycles',[['','Cycle: all'],['0','Cycle: 0×'],['1','Cycle: 1×'],['2','Cycle: 2×'],['3','Cycle: 3×+']],st.cycle)
  +menu('sort','Sort by',[['name','Sort: Name'],['id','Sort: Member ID'],['join','Sort: Join date'],['renew','Sort: Renewed to'],['status','Sort: Status']],st.sort);
 let rows=shown.map(personRow);
 if(st.group){
  /* grouped by area and club, as before: a person in two clubs is listed under each */
  const groups=new Map();
  /* only the memberships the chip and cycle menu ask for, as the old status filter did */
  const wanted=m=>(st.chip==='all'||(st.chip==='lapsed')===(rowState(m)==='bad'))&&(!st.cycle||(st.cycle==='3'?n(m.renewalCycle)>=3:n(m.renewalCycle)===n(st.cycle)));
  shown.forEach(p=>p.rows.filter(wanted).forEach(m=>{
   const c=clubOfNo(m.clubNumber);if(a&&memberArea(m)!==a)return;if(st.club&&c?.id!==st.club)return;
   const k=memberArea(m)+'|'+(c?.name||m.clubName||'Unknown club');
   if(!groups.has(k))groups.set(k,{c,people:new Map()});groups.get(k).people.set(p.id,p);
  }));
  rows=[];
  [...groups.keys()].sort().forEach(k=>{
   const g=groups.get(k),[ar,name]=k.split('|'),folded=st.fold.has(k);
   const current=memberRecords().filter(m=>g.c&&sameNo(m.clubNumber,g.c.number)&&m.active!==false).length,baseN=n(g.c?.baseMembers);
   rows.push({group:k,html:`<button type="button" class="hd-group" data-act="fold" data-id="${attr(k)}" aria-expanded="${!folded}"><b>${esc(ar)} · ${esc(name)}</b><span>Base ${baseN} · Current ${current}${baseN?' · '+Math.round(current/baseN*100)+'%':''}</span><i aria-hidden="true">${folded?'+':'−'}</i></button>`});
   if(!folded)[...g.people.values()].forEach(p=>rows.push(personRow(p)));
  });
 }
 const last=(db.membershipImports||[])[0]?.date;
 const foot=`<span>${last?'Snapshot '+esc(prettyDate(last)):'No roster snapshot'}</span><span class="hd-grow"></span>`
  +(st.group?`<button type="button" class="hd-link" data-act="fold-all">Collapse all</button><button type="button" class="hd-link" data-act="unfold-all">Expand all</button>`:'')
  +`<button type="button" class="hd-switch" data-act="group" role="switch" aria-checked="${st.group}"><span>Group by club</span><i aria-hidden="true"></i></button>`;
 const add=simple()?'':ico('add-member','Add a member','plus','','ds-pri ds-l');
 return {chips,menus,rows,add,empty:'No members match these filters.',foot};
}
function membersSummary(){
 const a=area(),records=memberRecords().filter(m=>(!a||memberArea(m)===a)&&m.active!==false),active=records.length;
 const unique=new Set(records.map(m=>String(m.memberId||m.name).toLowerCase())).size,dual=Math.max(0,active-unique);
 const snap=tiMembershipPaymentsSnapshot(),p=a?snap.areas?.[a]:scopedTiMembershipPayments();
 let pay='';
 if(p){
  const why=`Late ${p.late||0} · Oct ${p.oct||0} · Apr ${p.apr||0} · New ${p.new||0} · Charter ${p.charter||0}. A member renewed for both October–March and April–September counts as 2 payments but 1 person. ${tiPaymentSourceLabel()}.`;
  pay=`<span><b>${p.total}</b> payments this year ${ico('why',why,'info','','ds-s ds-quiet')}</span>`;
 }
 return `<span><b>${active}</b> active memberships</span><span class="hd-muted">${unique} people${dual?` · ${dual} in two clubs`:''}</span>${pay}`;
}
function nextRenewal(p){
 if(p.state==='bad')return '<span class="st-bad">Lapsed</span>';
 const m=String(p.main.renewThrough||'').match(/^(\d{4})-(\d{2})/);if(!m)return '—';
 return m[2]==='03'?`Apr ${m[1]} round`:m[2]==='09'?`Oct ${m[1]} round`:esc(monthYear(p.main.renewThrough));
}
function officerRolesOf(p){
 const names=new Set([p.name,...p.rows.map(m=>m.name)].map(x=>normalized(x||'')));
 return [...new Set((db.officerRecords||[]).filter(o=>!officerIsPast(o)&&names.has(normalized(o.name||''))).map(o=>excoPositionLabel(o.role)))];
}
function memberPanel(p,keys){
 const m=p.main,can=p.rows.some(x=>memberCanManage(x))&&!simple();
 const chinese=memberChineseName(m),aliases=memberNicknames(m),designation=memberDesignation(m)||'TM';
 const joins=p.rows.map(x=>String(x.clubJoinDate||'').slice(0,4)).filter(y=>/^\d{4}$/.test(y)).sort();
 const paths=memberPathways(m),primary=paths.find(x=>x.status==='ongoing'&&x.primary)||paths.find(x=>x.status==='ongoing');
 const pick=f=>{for(const r of p.rows){const v=String(r?.[f]||'').trim();if(v)return v;}return '';};
 const areas=[...new Set(p.rows.map(memberArea).filter(Boolean))];
 const roles=officerRolesOf(p);
 const email=pick('email'),phone=pick('phone'),address=pick('address');
 const note=String(pick('notes')).replace(/This member was in the pre-renewal roster[^.]*\./i,'Did not renew by Sep 30, 2026.');
 const paid=monthYear(m.renewThrough);
 const at=keys.indexOf(p.id);
 const membership=p.rows.map(r=>{const c=clubOfNo(r.clubNumber);return `<div class="hd-mem">
   <div><b>${esc(c?.name||r.clubName||'Unknown club')}</b> ${pill(r.active===false?'Past':'Active',r.active===false?'warn':'good')}
   <small>${[r.clubNumber?'Club '+esc(hdgClubNo(r.clubNumber)):'',r.memberId?'Member ID '+esc(r.memberId):'',r.clubJoinDate?'joined '+esc(shortMonthYear(r.clubJoinDate)):'',r.renewThrough?'paid to '+esc(shortMonthYear(r.renewThrough)):'',r.lastSeen?'last seen '+esc(shortMonthYear(r.lastSeen)):''].filter(Boolean).join(' · ')}</small></div>
   ${can&&memberCanManage(r)?ico('edit-member','Edit membership','edit',` data-id="${attr(r.key)}"`,'ds-s'):''}</div>`;}).join('');
 const chips=aliases.map(a=>`<span class="hd-alias">${esc(a)}${can?`<button type="button" data-act="alias-del" data-name="${attr(a)}" aria-label="Remove alias ${attr(a)}">×</button>`:''}</span>`).join('');
 const names=`${chinese?`<p class="hd-zh">${esc(chinese)}</p>`:''}<div class="hd-aliases">${chips||'<span class="hd-muted">No aliases yet</span>'}</div>
  ${can?`<div class="hd-add-row"><input type="text" class="hd-input" data-alias placeholder="Nickname" aria-label="Add a nickname or alias">${ico('alias-add','Add alias','plus','','ds-s')}${btn('alias-auto','Auto-suggest','','','ds-s ds-quiet')}</div>`:''}<small class="hd-muted">Used to match WhatsApp rosters</small>`;
 const pathList=paths.length?paths.map(x=>`<div class="hd-path"><div><b>${esc(pathwayDisplayName(x.pathway))}</b><small>${x.status==='completed'?'Completed':'Ongoing'}${x.primary?' · Primary':''}</small></div>
   ${S.members.paths&&can?`<span>${x.status==='ongoing'&&!x.primary?btn('path-primary','Make primary','',` data-path="${attr(x.pathway)}"`,'ds-s ds-quiet'):''}${btn('path-toggle',x.status==='completed'?'Mark ongoing':'Mark completed','',` data-path="${attr(x.pathway)}"`,'ds-s ds-quiet')}${ico('path-del','Remove '+pathwayDisplayName(x.pathway),'trash',` data-path="${attr(x.pathway)}"`,'ds-s ds-quiet')}</span>`:''}</div>`).join(''):'<span class="hd-muted">No Pathway recorded yet</span>';
 const manage=S.members.paths&&can?`<div class="hd-add-row wrap"><label class="hd-menu"><span class="hd-sr">Pathway</span><select data-path-name><option value="">Choose a Pathway</option>${ALL_PATHWAYS.map(x=>`<option value="${attr(x.name)}">${esc(x.name)} · ${esc(x.code)}</option>`).join('')}</select></label>
   <label class="hd-menu"><span class="hd-sr">Status</span><select data-path-status><option value="ongoing">Ongoing</option><option value="completed">Completed</option></select></label>
   <label class="hd-check"><input type="checkbox" data-path-primary> Primary</label>${btn('path-add','Add or update','plus','','ds-s ds-pri')}</div>`:'';
 return `<header class="hd-ph"><i class="hd-av big" aria-hidden="true">${esc(initials(memberPrimaryNickname(m)||p.name))}</i>
   <div class="hd-who"><h2>${esc(p.name)}</h2><p>${[esc(designation),joins.length?'Member since '+joins[0]:'',esc(clubShort(m))].filter(Boolean).join(' · ')}</p></div>
   ${pill(p.state==='bad'?'Lapsed':paid?'Paid to '+paid:'Active',p.state)}
   ${can?ico('edit-member','Edit member','edit',` data-id="${attr(m.key)}"`)+`<span class="hd-pop-host">${ico('menu','More','more')}<span class="hd-pop" hidden>${btn('del-member','Delete member','trash',` data-id="${attr(m.key)}"`,'ds-danger')}</span></span>`:''}
  </header>
  <div class="hd-facts">
   ${fact('role','Role',esc(roles.join(', ')||'Member'))}${fact('pin','Area',esc(areas.join(', ')||'Unassigned'))}
   ${fact('path','Pathways',primary?esc(pathwayDisplayName(primary.pathway))+(paths.length>1?` <span class="hd-muted">+${paths.length-1}</span>`:''):'—')}${fact('cal','Next renewal',nextRenewal(p))}
  </div>
  <div class="hd-tiles two">
   ${tile(p.rows.length>1?'Memberships':'Membership',membership)}
   ${tile('Contact',`${email?`<p>${svg('mail')}<a href="mailto:${attr(email)}">${esc(email)}</a></p>`:''}${phone?`<p>${svg('phone')}<span>${esc(phone)}</span></p>`:''}${address?`<p>${svg('pin')}<span>${esc(address)}</span></p>`:''}${email||phone||address?'':'<span class="hd-muted">No contact details recorded</span>'}`,'contact')}
   ${tile('Names & aliases',names)}
   <section class="hd-tile"><h4>Learning paths ${can?btn('path-manage',S.members.paths?'Done':'Manage','',` aria-expanded="${S.members.paths}"`,'ds-s ds-quiet'):''}</h4>${pathList}${manage}</section>
  </div>
  ${note?tile('Notes',`<p>${esc(note)}</p>`,'wide'):''}
  <div class="hd-acts">${ico('prev','Previous member','prev',at<=0?' disabled':'')}<span class="hd-muted">${at<0?'':at+1+' of '+keys.length}</span>${ico('next','Next member','next',at<0||at>=keys.length-1?' disabled':'')}<span class="hd-grow"></span>
   ${clubOfNo(m.clubNumber)?btn('open-club','Open club','club',` data-no="${attr(m.clubNumber)}"`):''}</div>`;
}

/* ================= the screen ================= */
const LIST={clubs:clubsList,officers:officersList,members:membersList};
const SUMMARY={clubs:clubsSummary,officers:officersSummary,members:membersSummary};
const PLACEHOLDER={clubs:'Search clubs or cities',officers:'Find a person or club',members:'Name, 中文名, nickname or ID'};
const current=()=>TABS.find(t=>$(t)?.classList.contains('active'))||'';
const root=t=>$(t)?.querySelector('.hd');
const phone=()=>matchMedia('(max-width:820px)').matches;
let views={};

function skeleton(t){
 const r=root(t);if(r.dataset.built)return r;r.dataset.built='1';
 r.innerHTML=`<p class="hd-sum"></p>
  <div class="hd-body">
   <div class="hd-card hd-list">
    <div class="hd-lh"><div class="hd-lhrow"><label class="hd-srch">${svg('search')}<input type="search" data-f="q" placeholder="${attr(PLACEHOLDER[t])}" aria-label="${attr(PLACEHOLDER[t])}" autocomplete="off"></label><span class="hd-add"></span></div>
     <div class="hd-chips" role="group" aria-label="Filter"></div><div class="hd-menus"></div></div>
    <div class="hd-rows" aria-label="${NOUN[t]}"></div>
    <div class="hd-foot"></div>
   </div>
   <div class="hd-card hd-panel"><div class="hd-back">${btn('back',NOUN[t],'back','','ds-quiet')}</div><div class="hd-editor"></div><div class="hd-view"></div></div>
  </div>`;
 r.addEventListener('click',e=>onClick(t,e));
 r.addEventListener('input',e=>{if(e.target.dataset.f==='q'){S[t].q=e.target.value;draw();}});
 r.addEventListener('change',e=>{const f=e.target.dataset.f;if(f&&f!=='q'){S[t][f]=e.target.value;draw();}});
 r.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('[data-alias]')){e.preventDefault();act(t,'alias-add',e.target);}});
 /* when an editor closes, the details come back */
 new MutationObserver(()=>{const host=r.querySelector('.hd-editor');if(r.classList.contains('editing')&&!host.childElementCount){r.classList.remove('editing');draw();}}).observe(r.querySelector('.hd-editor'),{childList:true});
 return r;
}
function topbar(){
 let box=$('hdTop');
 if(!box){
  const bar=$('hdgTop');if(!bar)return null;
  box=document.createElement('div');box.id='hdTop';box.className='no-print';
  box.innerHTML='<div class="ds-seg hd-tabs" role="group" aria-label="Directory"></div><div class="ds-seg hd-areas" role="group" aria-label="Area"></div>';
  bar.insertBefore(box,bar.querySelector('.hs-controls'));
  box.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b||!leaveEditor(current()))return;
   if(b.dataset.tab)go(b.dataset.tab);
   else setArea(b.dataset.area);
  });
 }
 return box;
}
function drawTop(t){
 const box=topbar();if(!box)return;
 box.hidden=!t;document.body.classList.toggle('hd-on',!!t);
 const nav=document.querySelector('#hdgSide .nav-link[data-tab="clubs"]');nav?.classList.toggle('hd-current',!!t);
 if(!t)return;
 const a=area();
 const counts={
  clubs:()=>roleClubs().filter(c=>!a||c.area===a).length,
  officers:()=>officerScope().filter(o=>!officerIsPast(o)).length,
  members:()=>people().filter(p=>p.state!=='bad').length
 };
 box.querySelector('.hd-tabs').innerHTML=TABS.filter(tabAllowed).map(x=>`<button type="button" data-tab="${x}" aria-pressed="${x===t}">${NOUN[x]} <b>${counts[x]()}</b></button>`).join('');
 const areas=roleScopedAreas(),mine=user().role==='area-director';
 box.querySelector('.hd-areas').innerHTML=(mine?areas:[{code:''},...areas]).map(x=>`<button type="button" data-area="${attr(x.code)}" aria-pressed="${x.code===a}">${esc(x.code||'All areas')}</button>`).join('');
 const title=$('pageTitle');if(title&&title.textContent!=='Directory')title.textContent='Directory';
}
function setArea(code){
 db.ui.activeAreaFilter=code;
 for(const id of ['clubFilterArea','officerAreaFilter'])if($(id))$(id).value=code;
 window.render?window.render():draw();
}
function go(t,keepSelection){
 if(!keepSelection)S[t].open=false;
 history.replaceState(null,'','#'+t);
 window._activateDashboardFromHash?.();
 window.scrollTo({top:0,behavior:'instant'});
 draw();
}
function draw(){
 const t=current();
 drawTop(t);
 if(!t||typeof db==='undefined'||!db)return;
 if(!tabAllowed(t)){go('clubs');return;}
 const r=skeleton(t),st=S[t],view=LIST[t](),editing=r.classList.contains('editing');
 views[t]=view;
 r.querySelector('.hd-sum').innerHTML=SUMMARY[t]();
 const box=r.querySelector('[data-f="q"]');if(box!==document.activeElement)box.value=st.q;
 r.querySelector('.hd-add').innerHTML=view.add;
 r.querySelector('.hd-chips').innerHTML=view.chips;
 r.querySelector('.hd-menus').innerHTML=view.menus;
 r.querySelector('.hd-menus').hidden=!view.menus;
 const items=view.rows.filter(x=>x.id);
 if(!items.some(x=>x.id===st.sel)){st.sel=items[0]?.id||'';if(!editing)st.open=false;}
 const list=r.querySelector('.hd-rows'),top=list.scrollTop;
 list.innerHTML=view.rows.length?view.rows.map(x=>x.group?x.html:`<button type="button" class="hd-row" data-id="${attr(x.id)}" aria-current="${x.id===st.sel}">${x.html}</button>`).join(''):`<p class="hd-none">${esc(view.empty)}</p>`;
 list.scrollTop=top;
 r.querySelector('.hd-foot').innerHTML=view.foot;r.querySelector('.hd-foot').hidden=!view.foot;
 r.classList.toggle('open',st.open||editing);
 const sel=items.find(x=>x.id===st.sel),panel=r.querySelector('.hd-view');
 if(editing)return;
 const typing=panel.contains(document.activeElement)&&document.activeElement.matches('input[type="text"]')?document.activeElement.value:null;
 panel.innerHTML=!sel?`<p class="hd-none">${esc(view.empty)}</p>`:t==='clubs'?(sel.p?prospectPanel(sel.p):clubPanel(sel.r)):t==='officers'?officerPanel(sel.x):memberPanel(sel.p,[...new Set(items.map(x=>x.id))]);
 if(typing!==null){const field=panel.querySelector('[data-alias]');if(field){field.value=typing;field.focus();}}
}
let queued=0;
const redraw=()=>{if(!queued)queued=setTimeout(()=>{queued=0;try{draw();}catch(e){console.error('v753',e);}},0);};

/* ---------- editors: the app's own forms, shown in place of the details ---------- */
let restore=null;
function hostDialog(t){
 const d=[...document.querySelectorAll('.v663-dlg')].find(x=>!x.hidden);if(!d)return;
 const r=root(t);r.classList.add('editing','open');r.querySelector('.hd-editor').replaceChildren(d);
 r.querySelector('.hd-panel').scrollIntoView({block:'nearest'});
}
/* a plain form (new member, new prospect) is borrowed from its hidden home and put back afterwards */
function hostForm(t,form,title,onSaved){
 const r=root(t),home=form.parentNode,after=form.nextSibling,box=document.createElement('div');
 box.className='hd-sheet';
 box.innerHTML=`<header class="hd-ph"><div class="hd-who"><h2>${esc(title)}</h2></div>${ico('cancel','Close without saving','close')}</header>`;
 box.appendChild(form);
 let dirty=false;const touch=()=>{dirty=true;};
 const done=()=>{form.removeEventListener('submit',saved);form.removeEventListener('input',touch);home.insertBefore(form,after);restore=null;box.remove();};
 const saved=()=>setTimeout(()=>{if(onSaved()){dirty=false;done();redraw();}},0);
 form.addEventListener('submit',saved);form.addEventListener('input',touch);
 restore=()=>{if(dirty&&!confirm('Discard your unsaved changes?'))return false;done();return true;};
 r.classList.add('editing','open');r.querySelector('.hd-editor').replaceChildren(box);
 form.querySelector('input:not([type="hidden"])')?.focus();
}
function leaveEditor(t){
 const r=t&&root(t);if(!r||!r.classList.contains('editing'))return true;
 if(restore)return restore();
 const d=r.querySelector('.hd-editor .v663-dlg');
 d?.querySelector('[data-act="close"]')?.click();
 return !d||d.hidden;
}
function addClub(){window.hdNewClub?.();hostDialog('clubs');}
function addMember(){
 refreshSelectOptions();resetMemberForm();
 const c=(db.clubs||[]).find(x=>x.id===S.members.club);if(c)$('memberClubEdit').value=c.id;
 $('memberStatusEdit').value='active';
 /* the app's own handler clears the name once it has saved */
 hostForm('members',$('memberForm'),'Add a member',()=>!$('memberNameEdit').value);
}
function addProspect(){
 refreshSelectOptions();$('prospectForm').reset();
 if(area())$('prospectArea').value=area();
 hostForm('clubs',$('prospectForm'),'Add a potential new club',()=>!$('prospectName').value);
}

/* ---------- actions ---------- */
function onClick(t,e){
 const st=S[t],row=e.target.closest('.hd-row'),c=e.target.closest('[data-chip]'),a=e.target.closest('[data-act]');
 if(row){
  if(!leaveEditor(t))return;
  st.sel=row.dataset.id;st.open=true;st.paths=false;draw();
  if(phone())window.scrollTo({top:0,behavior:'instant'});
  return;
 }
 if(c){if(!leaveEditor(t))return;st.chip=c.dataset.chip;st.open=false;draw();return;}
 if(a&&!a.closest('.v663-dlg')&&!a.disabled)act(t,a.dataset.act,a);
 else if(!e.target.closest('.hd-pop-host'))closePops();
}
const closePops=except=>document.querySelectorAll('.hd .hd-pop').forEach(p=>{if(p!==except)p.hidden=true;});
function member(t){return views[t]?.rows.find(x=>x.id===S[t].sel)?.p;}
function step(t,by){
 const ids=[...new Set((views[t]?.rows||[]).filter(x=>x.id).map(x=>x.id))],at=ids.indexOf(S[t].sel),next=ids[at+by];
 if(!next)return;
 S[t].sel=next;S[t].paths=false;draw();
 root(t).querySelector('.hd-row[aria-current="true"]')?.scrollIntoView({block:'nearest'});
}
function act(t,name,el){
 const st=S[t],id=el.dataset.id,no=el.dataset.no,path=el.dataset.path;
 if(name==='menu'){const pop=el.parentElement.querySelector('.hd-pop');closePops(pop);pop.hidden=!pop.hidden;el.setAttribute('aria-expanded',String(!pop.hidden));return;}
 closePops();
 const p=member(t);
 const saveMember=()=>{saveData();draw();};
 switch(name){
  case 'back':if(leaveEditor(t)){st.open=false;draw();}break;
  case 'cancel':leaveEditor(t);break;
  case 'order':st.down=!st.down;draw();break;
  case 'why':break;
  case 'open-club':openClubDirectory(no);break;
  case 'report':hdgOpenVisit(id);break;
  case 'edit-club':if(leaveEditor(t)){editClub(id);hostDialog(t);}break;
  case 'del-club':deleteClub(id);draw();break;
  case 'add-club':if(leaveEditor(t))addClub();break;
  case 'add-prospect':if(leaveEditor(t))addProspect();break;
  case 'del-prospect':deleteProspect(id);draw();break;
  case 'to-officers':S.officers.chip='all';S.officers.q='';select('officers',views.clubs.rows.find(x=>x.id===st.sel)?.r.number);break;
  case 'to-members':{const c=clubOfNo(no);S.members.club=c?.id||'';S.members.q='';S.members.chip='active';go('members');break;}
  case 'tli':cycleTliAttendance(id,el.dataset.field);draw();break;
  case 'edit-officer':if(leaveEditor(t)){editOfficerRecord(id);hostDialog(t);}break;
  case 'del-officer':deleteOfficerRecord(id);draw();break;
  case 'add-officer':if(leaveEditor(t)){const c=views.officers.rows.find(x=>x.id===st.sel)?.x.c;window.v663NewOfficer(no||c?.number||null);hostDialog(t);}break;
  case 'add-member':if(leaveEditor(t))addMember();break;
  case 'edit-member':if(leaveEditor(t)){editMemberRecord(id);hostDialog(t);}break;
  case 'del-member':deleteMemberRecord(id);draw();break;
  case 'group':st.group=!st.group;draw();break;
  case 'fold':st.fold.has(id)?st.fold.delete(id):st.fold.add(id);draw();break;
  case 'fold-all':views.members.rows.filter(x=>x.group).forEach(x=>st.fold.add(x.group));draw();break;
  case 'unfold-all':st.fold.clear();draw();break;
  case 'prev':step(t,-1);break;
  case 'next':step(t,1);break;
  case 'alias-add':{
   const field=el.closest('.hd-add-row').querySelector('[data-alias]'),value=cleanMemberAliasCandidate(field.value);if(!p||!value)return;
   setMemberNicknames(p.main,[...memberNicknames(p.main),value]);field.value='';field.blur();saveMember();break;}
  case 'alias-del':if(p){setMemberNicknames(p.main,memberNicknames(p.main).filter(x=>normalized(x)!==normalized(el.dataset.name)));saveMember();}break;
  case 'alias-auto':{
   if(!p)return;const hit=memberAutoAliasSuggestion(p.main);
   if(!hit){showDataSafetyNotice('No new reliable alias was found automatically. You can add one manually.','warn');return;}
   setMemberNicknames(p.main,[...memberNicknames(p.main),hit]);saveMember();showDataSafetyNotice(`${hit} was added as an alias for ${p.name}.`,'good');break;}
  case 'path-manage':st.paths=!st.paths;draw();break;
  case 'path-add':{
   const box=el.closest('.hd-add-row'),value=box.querySelector('[data-path-name]').value;if(!p||!value)return;
   upsertMemberPathway(p.main,value,box.querySelector('[data-path-status]').value,box.querySelector('[data-path-primary]').checked);saveMember();break;}
  case 'path-primary':if(p){upsertMemberPathway(p.main,path,'ongoing',true);saveMember();}break;
  case 'path-toggle':{
   const hit=p&&memberPathways(p.main).find(x=>normalized(x.pathway)===normalized(path));
   if(hit){upsertMemberPathway(p.main,path,hit.status==='completed'?'ongoing':'completed',false);saveMember();}break;}
  case 'path-del':if(p){removeMemberPathway(p.main,path);saveMember();}break;
 }
}
/* open the Directory on one club or person (links from other screens) */
function select(t,number){
 const c=number&&clubOfNo(number);
 if(c){
  if(t==='members')S.members.club=c.id;
  else{S[t].sel=c.id;S[t].chip='all';S[t].q='';S[t].open=true;}
  if(area()&&c.area!==area()&&user().role!=='area-director')db.ui.activeAreaFilter=c.area;
 }
 go(t,true);
}

window.addEventListener('keydown',e=>{
 const t=current();if(!t||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key!=='ArrowUp'&&e.key!=='ArrowDown'&&!(t==='members'&&(e.key==='ArrowLeft'||e.key==='ArrowRight')))return;
 const at=e.target;
 if(at!==document.body&&!root(t)?.contains(at))return;
 if(/^(INPUT|SELECT|TEXTAREA)$/.test(at.tagName)||root(t)?.classList.contains('editing'))return;
 if(document.querySelector('dialog[open],#clubProfileSheet.open:not([hidden]),.modal-backdrop.open'))return;
 e.preventDefault();e.stopImmediatePropagation();
 step(t,e.key==='ArrowUp'||e.key==='ArrowLeft'?-1:1);
},true);
document.addEventListener('click',e=>{if(!e.target.closest?.('.hd-pop-host'))closePops();});

window.hdDirDraw=redraw;
window.hdDirSelect=select;
const start=()=>{
 TABS.forEach(t=>{const s=$(t);if(s)new MutationObserver(redraw).observe(s,{attributes:true,attributeFilter:['class']});});
 /* only the role classes matter here; others (keyboard, theme) come and go while typing */
 const role=()=>[...document.body.classList].filter(c=>/^(role-|ad-|user-)/.test(c)).join(' ');
 let seen=role();
 new MutationObserver(()=>{if(role()!==seen){seen=role();redraw();}}).observe(document.body,{attributes:true,attributeFilter:['class']});
 redraw();
};
if(document.readyState==='complete')setTimeout(start,0);else window.addEventListener('load',()=>setTimeout(start,0));
})();
