/* v766: Community. Calendar (with the map as one view), Find a club, Recognition and Leaders.
   Screens only: meetings, rosters, clubs, District 87 profiles, DCP figures and leaders are the app's own data and
   functions; nothing new is saved. Meetings and Posters are not touched. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const H=v=>esc(v==null?'':v);
const narrow=()=>matchMedia('(max-width:820px)').matches;

/* ---------- icons and buttons ---------- */
const ICON={
 prev:'<path d="m15 6-6 6 6 6"/>',next:'<path d="m9 6 6 6-6 6"/>',
 filter:'<path d="M4 5h16l-6 8v6l-4-2v-4z"/>',
 ics:'<path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"/>',
 deck:'<rect x="3" y="5" width="18" height="11" rx="2"/><path d="M12 16v4M8 20h8"/>',
 addcal:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16M12 13v4M10 15h4"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 open:'<path d="M7 17 17 7M9 7h8v8"/>',
 info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.5"/>',
 trash:'<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
 copy:'<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 9V5H4v11h5"/>',
 club:'<circle cx="9" cy="8" r="3.2"/><path d="M3 19c0-3.3 2.7-5 6-5s6 1.7 6 5M16 5.5a3 3 0 0 1 0 5.8M18 14.5c2 .7 3 2.2 3 4.5"/>',
 msg:'<path d="M4 20l1.4-4.2A8 8 0 1 1 8.4 18.7z"/>',
 reset:'<path d="M5 12a7 7 0 1 0 2-5M5 4v4h4"/>',
 x:'<path d="m6 6 12 12M18 6 6 18"/>'
};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
const ico=(icon,label,attrs='',cls='ds-quiet')=>`<button type="button" class="ds-btn ds-m ${cls} ds-ico" aria-label="${H(label)}" ${attrs}>${svg(icon)}</button>`;
const seg=(label,items,current,act,attrs='')=>`<div class="ds-seg" role="group" aria-label="${H(label)}" ${attrs}>${items.map(([v,l,id])=>`<button type="button" ${id?`id="${id}"`:''} data-cm="${act}" data-v="${H(v)}" aria-pressed="${v===current}">${H(l)}</button>`).join('')}</div>`;

/* ---------- small helpers ---------- */
const pad=n=>String(n).padStart(2,'0');
const isoOf=(y,m,d)=>`${y}-${pad(m+1)}-${pad(d)}`;
const dateOf=iso=>new Date(`${iso}T12:00:00`);
const addDays=(iso,n)=>{const d=dateOf(iso);d.setDate(d.getDate()+n);return isoOf(d.getFullYear(),d.getMonth(),d.getDate());};
const mondayOf=iso=>addDays(iso,-((dateOf(iso).getDay()+6)%7));
const fmt=(iso,o)=>dateOf(iso).toLocaleDateString('en-GB',o).replace(/,/g,'');
const dayText=iso=>fmt(iso,{weekday:'short',day:'numeric',month:'short'});
const todayISO=()=>communityDisplayNow().iso;
const norm=v=>normalized(v);
const plural=(n,word,many)=>`${n} ${n===1?word:many||word+'s'}`;
const me=()=>activeDashboardUser();
const isMember=()=>me().role==='member';
const areaCodes=()=>(db.areas||[]).map(a=>a.code);
const toneOf=code=>{const i=areaCodes().indexOf(code);return i<0?'var(--ds-neutral-mark)':`var(--ds-area-${i%4+1})`;};
const badge=(text,code)=>`<span class="cm-badge" style="--c:${toneOf(code||text)}">${H(text)}</span>`;
const clubByNumber=no=>no?(db.clubs||[]).find(c=>norm(c.number)===norm(no))||null:null;
const shortName=c=>taskClubShortName({clubNumber:c.number})||c.name||'Club';
const initials=name=>String(name||'?').trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase();
const isOnline=mode=>district87ModeKey({meetingMode:mode})==='ONLINE';
const clock24=t=>{const m=parseClockMinutes(t);return m==null?'':`${pad(Math.floor(m/60))}:${pad(m%60)}`;};
const IANA={WIB:'Asia/Jakarta',WITA:'Asia/Makassar',WIT:'Asia/Jayapura',MYT:'Asia/Kuala_Lumpur'};
const fileName=t=>String(t||'meeting').replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'')||'meeting';
const saveIcs=(record,uid)=>downloadBlob(`${fileName(record.title)}.ics`,['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Hello Division G!//EN',eventToIcs(record,uid),'END:VCALENDAR'].join('\r\n'),'text/calendar;charset=utf-8');
const openTab=tab=>document.querySelector(`.nav [data-tab="${tab}"]`)?.click();

function toast(text){
 let t=$('cmToast');
 if(!t){t=document.createElement('div');t.id='cmToast';t.setAttribute('role','status');document.body.appendChild(t);}
 const host=document.querySelector('dialog[open]')||document.body;
 if(t.parentNode!==host)host.appendChild(t);
 t.textContent=text;t.classList.add('show');
 clearTimeout(t.timer);t.timer=setTimeout(()=>t.classList.remove('show'),text.length>40?6000:2200);
}
function copyText(text,done){
 const fallback=()=>{
  const a=document.createElement('textarea');a.value=text;a.style.position='fixed';a.style.opacity='0';
  (document.querySelector('dialog[open]')||document.body).appendChild(a);a.select();
  let ok=false;try{ok=document.execCommand('copy');}catch(_){}
  a.remove();toast(ok?done:`Could not copy. The message is: ${text}`);
 };
 if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text).then(()=>toast(done),fallback);else fallback();
}

/* ---------- what is on screen (memory only, nothing saved) ---------- */
const state={chosen:false,view:narrow()?'list':'month',home:narrow()?'list':'month',type:'',week:'',earlier:false,myClub:'',
 club:'',sheet:'',days:new Set(),time:'',sort:'soon'};
let shown=new Map();

/* ---------- meetings ---------- */
/* the app's own month list, for the types asked for, whatever the type switch says */
function monthItems(y,m,type){
 const sel=$('communityEventType'),old=sel?sel.value:'';if(sel)sel.value=type;
 try{return communityCalendarEventsForMonth(y,m).map(e=>({...e,iso:isoOf(y,m,e.day)}));}
 finally{if(sel)sel.value=old;}
}
function between(from,to,type){
 const out=[],end=dateOf(to);
 for(let d=new Date(dateOf(from).getFullYear(),dateOf(from).getMonth(),1);d<=end;d=new Date(d.getFullYear(),d.getMonth()+1,1))
  out.push(...monthItems(d.getFullYear(),d.getMonth(),type).filter(e=>e.iso>=from&&e.iso<=to));
 return out.sort((a,b)=>a.iso.localeCompare(b.iso)||divisionGCalendarEventSort(a,b));
}
const kindOf=e=>e.kind==='TLI'?'tli':e.kind==='Contest'?'ct':e.special?'sp':'club';
function colourOf(e){
 if(kindOf(e)!=='club')return '';
 const b=calendarEventBrand(e);return b.known?`#${b.fill}`:'var(--ds-neutral-mark)';
}
function titleOf(e){
 if(e.kind!=='Club meeting'||e.communityEvent)return e.title;
 if(e.extraSeries)return calendarEventShortTitle(e);
 const c=clubByNumber(e.clubNumber);return c?shortName(c):e.title;
}
/* where it is: an online meeting never shows a venue or city */
function placeOf(e){
 const c=clubByNumber(e.clubNumber);
 if(e.kind!=='Club meeting')return e.area&&e.area!=='Division G'?String(e.area):'Division G';
 if(isOnline(e.mode))return 'Online';
 const city=e.special?e.venue:(c?divisionMapLocationLabel(c):'');
 const both=/hybrid|option/i.test(e.mode||'');
 return [city,both?'online':''].filter(Boolean).join(' + ');
}
function tile(e,i,full){
 const c=colourOf(e);
 return `<button type="button" class="cm-ev is-${kindOf(e)}" ${c?`style="--c:${c}"`:''} data-cm="event" data-v="${e.iso}:${i}">
  <b>${H(e.time||'TBA')}</b><span>${H(titleOf(e))}</span>${full&&e.special?`<em>${H(e.specialTitle)}</em>`:''}</button>`;
}

/* ---------- calendar card ---------- */
const cursor=()=>communityCalendarCursor;
function weekStart(){
 if(state.week)return state.week;
 const t=todayISO(),c=cursor();
 return mondayOf(dateOf(t).getMonth()===c.getMonth()&&dateOf(t).getFullYear()===c.getFullYear()?t:isoOf(c.getFullYear(),c.getMonth(),1));
}
function step(by){
 if(state.view==='week'){
  state.week=addDays(weekStart(),7*by);
  const d=dateOf(state.week);communityCalendarCursor=new Date(d.getFullYear(),d.getMonth(),1);
 }else{state.week='';communityCalendarCursor=new Date(cursor().getFullYear(),cursor().getMonth()+by,1);}
 state.earlier=false;renderCommunityCalendar();renderCommunityEvents();
}
function goToday(){
 const t=dateOf(todayISO());communityCalendarCursor=new Date(t.getFullYear(),t.getMonth(),1);
 state.week='';state.earlier=false;renderCommunityCalendar();renderCommunityEvents();
}
function monthGrid(){
 const y=cursor().getFullYear(),m=cursor().getMonth(),items=monthItems(y,m,state.type),today=todayISO();
 items.forEach(e=>{if(!shown.has(e.iso))shown.set(e.iso,[]);shown.get(e.iso).push(e);});
 const first=(new Date(y,m,1).getDay()+6)%7,total=daysInMonth(y,m),cells=[];
 for(let i=0;i<first;i++)cells.push('<div class="cm-day is-out"></div>');
 for(let d=1;d<=total;d++){
  const iso=isoOf(y,m,d),list=(shown.get(iso)||[]).sort(divisionGCalendarEventSort);
  cells.push(`<div class="cm-day ${iso===today?'is-today':''}"><i>${d}</i>${list.slice(0,3).map((e,i)=>tile(e,i)).join('')}
   ${list.length>3?`<button type="button" class="cm-more" data-cm="day" data-v="${iso}">+${list.length-3} more</button>`:''}</div>`);
 }
 return `<div class="cm-month"><div class="cm-wd">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>`<span>${d}</span>`).join('')}</div>${cells.join('')}</div>`;
}
function weekGrid(){
 const start=weekStart(),end=addDays(start,6),today=todayISO();
 between(start,end,state.type).forEach(e=>{if(!shown.has(e.iso))shown.set(e.iso,[]);shown.get(e.iso).push(e);});
 return `<div class="cm-week">${Array.from({length:7},(_,n)=>{
  const iso=addDays(start,n),list=shown.get(iso)||[];
  return `<div class="cm-day ${iso===today?'is-today':''}"><i>${H(fmt(iso,{weekday:'short',day:'numeric'}))}</i>${list.map((e,i)=>tile(e,i,true)).join('')||'<span class="cm-none">–</span>'}</div>`;
 }).join('')}</div>`;
}
function listRows(){
 const y=cursor().getFullYear(),m=cursor().getMonth(),today=todayISO();
 let items=monthItems(y,m,state.type).sort((a,b)=>a.day-b.day||divisionGCalendarEventSort(a,b));
 const past=items.filter(e=>e.iso<today).length,current=today.slice(0,7)===`${y}-${pad(m+1)}`;
 if(current&&!state.earlier)items=items.filter(e=>e.iso>=today);
 items.forEach(e=>{if(!shown.has(e.iso))shown.set(e.iso,[]);shown.get(e.iso).push(e);});
 const user=me(),canDelete=e=>e.special&&!e.communityEvent&&!isMember()&&(user.role!=='area-director'||clubByNumber(e.clubNumber)?.area===user.area);
 const rows=[...shown.entries()].flatMap(([iso,list])=>list.map((e,i)=>{
  const c=colourOf(e),k=kindOf(e),name=titleOf(e);
  return `<li class="cm-row is-${k}" ${c?`style="--c:${c}"`:''}>
   <button type="button" class="cm-rmain" data-cm="event" data-v="${iso}:${i}">
    <span class="cm-date ${iso===today?'is-today':''}"><small>${H(fmt(iso,{weekday:'short'}))}</small><b>${dateOf(iso).getDate()}</b></span>
    <span class="cm-txt"><b>${H(name)}</b><small>${H([`${e.time||'Time TBA'} ${e.timezone||''}`.trim(),placeOf(e),e.special?e.specialTitle:''].filter(Boolean).join(' · '))}</small></span>
   </button>
   ${k==='sp'?'<span class="cm-pill is-sp">Special</span>':k==='tli'?'<span class="cm-pill is-tli">TLI</span>':k==='ct'?'<span class="cm-pill is-ct">Contest</span>':''}
   <span class="cm-acts">
    ${e.special?ico('ics',`Add to my calendar: ${name}`,`data-cm="ics-special" data-v="${H(e.specialId)}"`):''}
    ${k==='tli'||k==='ct'?ico('ics',`Add to my calendar: ${name}`,`data-cm="ics-event" data-v="${H(e.kind)}" data-t="${H(e.title)}"`):''}
    ${e.clubNumber?ico('club',`Club profile: ${name}`,`data-cm="club" data-v="${H(e.clubNumber)}"`):''}
    ${canDelete(e)?ico('trash',`Delete special meeting: ${name}`,`data-cm="delete" data-v="${H(e.specialId)}"`):''}
   </span></li>`;
 }));
 const range=current&&past?`<button type="button" class="ds-btn ds-m ds-quiet" data-cm="earlier" aria-expanded="${state.earlier}">${state.earlier?'Hide earlier days':`Show ${past} earlier this month`}</button>`:'';
 const after=new Date(y,m+1,1),none=`<p class="cm-empty">Nothing on the calendar for the rest of this month.</p><button type="button" class="ds-btn ds-m ds-quiet" data-cm="step" data-v="1"><span>Show ${H(fmt(isoOf(after.getFullYear(),after.getMonth(),1),{month:'long',year:'numeric'}))}</span></button>`;
 return `${range}<ul class="cm-list">${rows.join('')}</ul>${rows.length?'':none}`;
}
function drawCalendarCard(){
 const host=$('cmBody');if(!host)return;
 syncCommunityCalendarScopeControls();syncCalendarRegionControls();
 const zone=communityDisplayTimezone();
 $('calendarTimezoneWIB')?.setAttribute('aria-pressed',String(zone==='WIB'));
 $('calendarTimezoneWITA')?.setAttribute('aria-pressed',String(zone==='WITA'));
 const map=state.view==='map';
 document.querySelectorAll('#cmViews button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===state.view)));
 document.querySelectorAll('#cmTypes button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===state.type)));
 $('communityEventType').value=state.type;
 ['cmNav','cmTypeRow','cmFoot'].forEach(id=>{if($(id))$(id).hidden=map;});
 $('communityDivisionMap').hidden=!map;host.hidden=map;
 shown=new Map();
 if(map){host.innerHTML='';renderDivisionMap();return;}
 const y=cursor().getFullYear(),m=cursor().getMonth();
 const start=weekStart();
 $('communityCalendarTitle').textContent=state.view==='week'
  ?`${fmt(start,{day:'numeric',month:'short'})} – ${fmt(addDays(start,6),{day:'numeric',month:'short',year:'numeric'})}`
  :fmt(isoOf(y,m,1),{month:'long',year:'numeric'});
 host.innerHTML=state.view==='month'?monthGrid():state.view==='week'?weekGrid():listRows();
 const range=divisionGYearEndRecessRange(y,m);
 $('cmRecess').textContent=range?`Year-end break: regular club meetings pause ${range}. Special meetings stay on the calendar.`:'';
 $('cmZone').textContent=`Times in ${zone} · click an event for details`;
}

/* ---------- next meeting and roles ---------- */
function nextMeeting(c){
 const p=publicClubProfile(c);if(p.inactive)return null;
 const zone=communityDisplayTimezone(),now=communityDisplayNow(zone),out=[];
 const add=(source,start,end,srcZone,extra)=>{
  const s=displayEventTime(start,srcZone),iso=shiftISODate(source,s.dayShift),mins=parseClockMinutes(s.time);
  if(iso<now.iso||(iso===now.iso&&mins!=null&&mins+90<now.minutes))return;
  out.push({source,iso,time:s.time,start,end,srcZone,zone,...extra});
 };
 const base=dateOf(todayISO());
 clubRecurringSeries(c).forEach(series=>{
  for(let k=0;k<3;k++){
   const d=new Date(base.getFullYear(),base.getMonth()+k,1);
   const h=meetingHours(series.schedule);
   recurringMeetingDays(series.schedule,d.getFullYear(),d.getMonth()).forEach(day=>add(isoOf(d.getFullYear(),d.getMonth(),day),
    h.start,h.end,series.timezone||clubTimezoneInfo(c,p).alias,
    {title:series.primary?shortName(c):series.title,mode:series.meetingMode,place:series.location,special:false}));
  }
 });
 (db.database?.specialMeetings||[]).filter(x=>!x.communityEvent&&x.date&&norm(x.clubNumber)===norm(c.number))
  .forEach(x=>add(x.date,x.start,x.end,x.timezone||clubTimezoneInfo(c,p).alias,{title:shortName(c),mode:x.mode,place:x.venue,special:true,theme:x.title}));
 return out.sort((a,b)=>a.iso.localeCompare(b.iso)||(parseClockMinutes(a.time)||0)-(parseClockMinutes(b.time)||0))[0]||null;
}
const whereText=(c,m)=>isOnline(m.mode)?'Online':[divisionMapLocationLabel(c),/hybrid|option/i.test(m.mode||'')?'online':''].filter(Boolean).join(' + ');
const rosterFor=(c,m)=>m?agendaStore().find(r=>norm(r.clubNumber)===norm(c.number)&&r.meetingDate===m.source)||null:null;
const CORE=[['tom','Toastmaster'],['ttm','Table Topics Master'],['ge','General Evaluator'],['timer','Timer'],['ahCounter','Ah-Counter'],['grammarian','Grammarian']];
const filled=v=>agendaIsPlaceholder(v)?'':String(v).trim();
/* the meeting's roles as the pasted roster has them; null when nothing has been posted */
function slots(rec){
 if(!rec)return null;
 const out=CORE.map(([k,label])=>({label,who:filled(rec.roles?.[k])}));
 (rec.speakers||[]).forEach((s,i)=>out.push({label:`Speaker ${i+1}`,who:filled(s.name)},{label:`Evaluator ${i+1}`,who:filled(s.evaluator)}));
 return out.some(x=>x.who)?out:null;
}
const fill=list=>({done:list.filter(x=>x.who).length,all:list.length});
/* the clubs the signed-in leader is a member of, matched by name in the member list */
function myClubs(){
 if(isMember())return [];
 const name=norm(me().name);
 const numbers=new Set((db.memberRecords||[]).filter(m=>m.active!==false&&norm(m.name)===name).map(m=>norm(m.clubNumber)));
 return (db.clubs||[]).filter(c=>numbers.has(norm(c.number)));
}
const soonest=clubs=>clubs.map(c=>({c,m:nextMeeting(c)})).filter(x=>x.m)
 .sort((a,b)=>a.m.iso.localeCompare(b.m.iso)||(parseClockMinutes(a.m.time)||0)-(parseClockMinutes(b.m.time)||0));
function cardClub(upcoming){
 const picked=clubByNumber(state.myClub);
 if(picked)return {c:picked,m:nextMeeting(picked)};
 const mine=myClubs(),own=soonest(mine)[0];
 if(own)return own;
 return mine[0]?{c:mine[0],m:null}:upcoming[0]||null;
}
const signName=()=>isMember()?'':me().name;
const signMessage=(role,m,name)=>`Hi all, I'd like to take ${role} on ${dayText(m.source)}.${name?` — ${name}`:''}`;
function nextCard(pick){
 const clubs=calendarScopedClubsForRole().filter(c=>!publicClubProfile(c).inactive).sort((a,b)=>shortName(a).localeCompare(shortName(b)));
 if(!pick)return `<section class="cm-card cm-next"><h3>Next meeting</h3><p class="cm-empty">No upcoming club meeting on the calendar.</p></section>`;
 const {c,m}=pick,own=myClubs().some(x=>x.id===c.id),rec=rosterFor(c,m),list=slots(rec),f=list&&fill(list);
 const open=list?list.filter(x=>!x.who):[],people=list?[...new Set(list.map(x=>x.who).filter(Boolean))]:[];
 return `<section class="cm-card cm-next">
  <h3>${own?'Your club · next meeting':'Next meeting'}</h3>
  <select class="cm-sel" data-cm="club-pick" aria-label="Show another club’s next meeting">${clubs.map(x=>`<option value="${H(x.number)}"${x.id===c.id?' selected':''}>${H(shortName(x))}</option>`).join('')}</select>
  ${m?`<p class="cm-when">${H([dayText(m.iso),`${m.time||'Time TBA'} ${m.zone}`,whereText(c,m)].filter(Boolean).join(' · '))}</p>
  ${rec?.theme||m.theme?`<p class="cm-theme">${m.theme?H(m.theme):`Theme: ${H(rec.theme)}`}</p>`:''}
  ${list?`<div class="cm-roles" style="--n:${f.all}" role="img" aria-label="${f.done} of ${f.all} roles filled">${list.map((x,i)=>`<i class="${i<f.done?'on':''}"></i>`).join('')}</div>
   <div class="cm-fill"><b>${f.done} / ${f.all} roles filled</b><span class="cm-stack" aria-hidden="true">${people.slice(0,4).map(n=>`<i>${H(initials(n))}</i>`).join('')}${people.length>4?`<i>+${people.length-4}</i>`:''}</span></div>
   ${open.length?`<div class="cm-chips">${open.slice(0,4).map(x=>`<button type="button" class="cm-open" data-cm="take" data-v="${H(x.label)}" aria-label="Copy a sign-up message for ${H(x.label)}">${H(x.label)}</button>`).join('')}${open.length>4?`<button type="button" class="cm-open" data-cm="pick">+${open.length-4} more</button>`:''}</div>`:'<p class="cm-note">All roles are taken.</p>'}`
  :`<div class="cm-roles is-none" aria-hidden="true"><i></i></div><p class="cm-note">Roles not posted yet</p>`}
  <div class="cm-actrow">
   ${open.length?`<button type="button" class="ds-btn ds-m ds-pri" data-cm="pick"><span>Sign up</span></button>`:''}
   <span class="cm-grow"></span>
   ${ico('open','Open this meeting in Meetings',`data-cm="meeting" data-v="${H(c.number)}"`)}
   ${ico('addcal','Add to my calendar',`data-cm="ics-next" data-v="${H(c.number)}"`)}
  </div>
  ${open.length?'<p class="cm-small">Sign up copies a message for your club’s WhatsApp group. Nothing is saved in the app.</p>':''}`
  :'<p class="cm-empty">No meeting day is on file for this club.</p>'}
 </section>`;
}
function moreCard(upcoming,except){
 const rows=upcoming.filter(x=>x.c.id!==except).slice(0,4);
 if(!rows.length)return '';
 return `<section class="cm-card"><h3>More in Division G</h3><ul class="cm-mini">${rows.map(({c,m})=>{
  const list=slots(rosterFor(c,m)),f=list&&fill(list);
  return `<li><span class="cm-date"><small>${H(fmt(m.iso,{weekday:'short'}))}</small><b>${dateOf(m.iso).getDate()}</b></span>
   <button type="button" class="cm-rmain" data-cm="club-show" data-v="${H(c.number)}" aria-label="Show the next meeting of ${H(shortName(c))}"><span class="cm-txt"><b>${H(m.title)}</b><small>${H([`${m.time||'TBA'} ${m.zone}`,whereText(c,m)].join(' · '))}</small></span></button>
   ${m.special?'<span class="cm-pill is-sp">Special</span>':f?`<span class="cm-pill ${f.done===f.all?'is-full':''}" aria-label="${f.done} of ${f.all} roles filled">${f.done}/${f.all}</span>`:''}</li>`;
 }).join('')}</ul></section>`;
}
function upcomingDated(){
 const today=todayISO(),user=me(),out=[];
 (db.tlis||[]).filter(t=>t.date>=today&&calendarRelevantTliForRole(t,user)).forEach(t=>out.push({iso:t.date,name:t.name,kind:'tli',tab:'tli',go:'Open in TLI training'}));
 (db.contests||[]).filter(c=>c.date>=today&&calendarRelevantContestForRole(c,user)).forEach(c=>out.push({iso:c.date,name:c.title||'Contest',kind:'ct',tab:'contests',go:'Open in Contests'}));
 return out.sort((a,b)=>a.iso.localeCompare(b.iso));
}
function eventsCard(dated){
 if(!dated.length)return '';
 return `<section class="cm-card"><h3>Division events</h3><ul class="cm-mini">${dated.slice(0,4).map(x=>`<li class="is-${x.kind}">
   <span class="cm-date"><small>${H(fmt(x.iso,{month:'short'}))}</small><b>${dateOf(x.iso).getDate()}</b></span>
   <span class="cm-txt"><b>${H(x.name)}</b><small>${x.kind==='tli'?'TLI':'Contest'}</small></span>
   ${isMember()?'':ico('open',x.go,`data-cm="tab" data-v="${x.tab}"`)}</li>`).join('')}</ul></section>`;
}
function summary(dated){
 const today=todayISO(),start=mondayOf(today),week=between(start,addDays(start,6),'Club meeting');
 const m=dateOf(today),month=monthItems(m.getFullYear(),m.getMonth(),'Club meeting').filter(e=>e.special);
 const openRoles=week.filter(e=>{const c=clubByNumber(e.clubNumber);if(!c||e.iso<today)return false;const list=slots(rosterFor(c,{source:e.iso}));return list&&list.some(x=>!x.who);}).length;
 const tli=dated.find(x=>x.kind==='tli'),contest=dated.find(x=>x.kind==='ct');
 return [`<span><b>${week.filter(e=>!e.special).length}</b> club meetings this week</span>`,
  month.length?`<span><b>${month.length}</b> special ${month.length===1?'meeting':'meetings'} in ${H(fmt(today,{month:'long'}))}</span>`:'',
  tli?`<span>Next TLI <b>${H(dayText(tli.iso))}</b></span>`:'',
  contest?`<span>Next contest <b>${H(dayText(contest.iso))}</b></span>`:'',
  openRoles?`<span><b>${openRoles}</b> ${openRoles===1?'meeting':'meetings'} with open roles</span>`:''].join('');
}
function drawSide(){
 const side=$('cmSide');if(!side)return;
 renderSpecialMeetingClubOptions();
 const upcoming=soonest(calendarScopedClubsForRole()),pick=cardClub(upcoming),dated=upcomingDated();
 const held=side.contains(document.activeElement)?document.activeElement.dataset.cm:'';
 side.innerHTML=nextCard(pick)+moreCard(upcoming,pick?.c.id)+eventsCard(dated);
 if(held)side.querySelector(`[data-cm="${held}"]`)?.focus({preventScroll:true});
 $('cmSum').innerHTML=summary(dated);
 $('cmAddSpecial').hidden=isMember();
}

/* ---------- the map view: today's map, with a few things added after it draws ---------- */
/* a schematic WIB / WITA boundary, as longitude and latitude */
const ZONE_LINE=[[114.43,-9.3],[114.43,-7.2],[114.4,-5],[114.4,-3.5],[115,-2.6],[115.5,-1.9],[115.6,-1.2],[114.7,-.2],[113.8,.7],[114.6,1.4]];
function decorateMap(){
 const host=$('communityDivisionMap'),stage=host?.querySelector('.dmap-stage');
 if(!host)return;
 const clubs=calendarScopedClubsForRole().filter(c=>!publicClubProfile(c).inactive);
 const nextText=c=>{const m=nextMeeting(c);return m?`Next ${dayText(m.iso)} · ${m.time||'TBA'}`:'';};
 host.querySelectorAll('.dmap-club').forEach(b=>{
  if(b.dataset.cmDone)return;b.dataset.cmDone='1';
  const c=clubByNumber((b.getAttribute('onclick')||'').match(/'(\d+)'/)?.[1]);if(!c)return;
  b.style.setProperty('--c',toneOf(c.area));
  const text=nextText(c);if(text)b.insertAdjacentHTML('beforeend',`<small class="cm-mapnext">${H(text)}</small>`);
 });
 if(!stage)return;
 const groups=new Map();
 clubs.forEach(c=>{const k=dmapPlace(c).key;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(c);});
 stage.querySelectorAll('.dmap-pin').forEach(pin=>{
  if(pin.querySelector('.cm-pins'))return;
  pin.insertAdjacentHTML('beforeend',`<span class="cm-pins" aria-hidden="true">${(groups.get(pin.dataset.dkey)||[]).map(c=>`<s style="--c:${toneOf(c.area)}"></s>`).join('')}</span>`);
 });
 const art=stage.querySelector('.d87-svg');
 if(art&&!art.querySelector('.cm-zline')){
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('class','cm-zline');
  path.setAttribute('d',ZONE_LINE.map(([lon,lat],i)=>{const f=d87Frame(lat,lon);return `${i?'L':'M'}${f.x.toFixed(1)} ${f.y.toFixed(1)}`;}).join(''));
  art.appendChild(path);
  [['WIB',113.1,-5.6],['WITA',115.9,-5.6]].forEach(([text,lon,lat])=>{
   const f=d87Frame(lat,lon),s=document.createElement('span');s.className='cm-tz';s.textContent=text;
   s.dataset.fx=f.x.toFixed(2);s.dataset.fy=f.y.toFixed(2);stage.appendChild(s);
  });
  d87Apply(stage);
 }
 const online=groups.get('online')||[];
 if(online.length&&!stage.querySelector('.cm-online')){
  stage.insertAdjacentHTML('beforeend',`<div class="cm-online"><b>Online · ${plural(online.length,'club')}</b>${online.map(c=>`<button type="button" data-cm="club" data-v="${H(c.number)}" style="--c:${toneOf(c.area)}">${H(shortName(c))}</button>`).join('')}</div>`);
 }
}
const drawMap=window.renderDivisionMap;
window.renderDivisionMap=function(){
 const r=drawMap.apply(this,arguments);
 try{
  const b=$('communityViewMap');if(b)b.setAttribute('aria-pressed',String(state.view==='map'));
  if(d87State.view!=='d87')decorateMap();
 }catch(e){console.warn('v766 map',e);}
 return r;
};

/* ---------- forms in the app's own sheet ---------- */
function addSpecial(){
 const form=$('specialMeetingForm');if(!form)return;
 renderSpecialMeetingClubOptions();clearSpecialMeetingForm();
 window.hdSheet.open({form,eyebrow:'Community · Calendar',title:'Add a special meeting',sub:'An extra club meeting outside the regular schedule',
  saveLabel:'Add to calendar',clear:clearSpecialMeetingForm,focus:'#specialMeetingClub'});
}
const saveSpecial=window.saveSpecialMeeting;
window.saveSpecialMeeting=function(event){
 const count=()=>(db.database?.specialMeetings||[]).length,before=count();
 saveSpecial.apply(this,arguments);
 if(count()>before&&window.hdSheet.form()===$('specialMeetingForm')){window.hdSheet.close(true);toast('Added to the calendar');}
};
function pickRole(){
 const pick=cardClub(soonest(calendarScopedClubsForRole()));if(!pick?.m)return;
 const {c,m}=pick,list=slots(rosterFor(c,m));if(!list)return;
 const first=list.findIndex(x=>!x.who);
 const form=document.createElement('form');form.id='cmRoleForm';
 form.innerHTML=`<fieldset class="cm-pickroles"><legend>Open and filled roles</legend>${list.map((x,i)=>x.who
   ?`<p class="cm-taken"><span>${H(x.label)}</span><small>${H(x.who)}</small></p>`
   :`<label><input type="radio" name="cmRole" value="${H(x.label)}" data-nosnap ${i===first?'checked':''}><span>${H(x.label)}</span><small>Open</small></label>`).join('')}</fieldset>
  <div class="hds-f"><label for="cmRoleName">Your name</label><input id="cmRoleName" type="text" value="${H(signName())}" data-nosnap autocomplete="name"></div>
  <p class="cm-small">This copies a message for your club’s WhatsApp group. Nothing is saved in the app.</p>`;
 form.addEventListener('submit',e=>{
  e.preventDefault();
  const role=form.querySelector('input[name="cmRole"]:checked')?.value;if(!role)return;
  const text=signMessage(role,m,String(form.querySelector('#cmRoleName').value||'').trim());
  window.hdSheet.close(true);copyText(text,'Copied');
 });
 window.hdSheet.open({form,eyebrow:`${shortName(c)} · ${dayText(m.iso)}`,title:'Pick a role',saveLabel:'Copy message'});
}
function appoint(){
 const user=me(),scope=leadershipScopeForUser(user);if(!scope)return;
 const form=document.createElement('form');form.id='cmTeamForm';
 form.innerHTML=`<section><h3>${H(scope.label)} support team</h3><div class="hds-g2">
  <div class="hds-f full"><label for="leadershipTeamRole">Role</label><select id="leadershipTeamRole">${leadershipRoleChoices(user).map(r=>`<option>${H(r)}</option>`).join('')}</select></div>
  <div class="hds-f full"><label for="leadershipTeamPerson">Member or appointee name</label><input id="leadershipTeamPerson" list="cmMemberNames" required><datalist id="cmMemberNames">${leadershipMemberNames().map(n=>`<option value="${H(n)}"></option>`).join('')}</datalist></div>
 </div></section>`;
 form.addEventListener('submit',e=>{
  const count=()=>ensureLeadershipTeams().length,before=count();
  appointLeadershipTeamMember(e);
  if(count()>before){window.hdSheet.close(true);renderCommunityCouncil();toast('Appointed');}
 });
 window.hdSheet.open({form,eyebrow:'Community · Leaders',title:'Appoint a team member',saveLabel:'Appoint',focus:'#leadershipTeamPerson'});
}

/* ---------- find a club ---------- */
const DAYS=['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];
const daysIn=s=>DAYS.map((d,i)=>new RegExp(d,'i').test(s||'')?i:-1).filter(i=>i>=0);
const zoneOf=x=>x.zone||(x.schedule.match(/GMT[+-]\d{1,2}(?::\d{2})?/i)||[''])[0];
const timeBand=s=>{const m=parseClockMinutes(meetingHours(s).start);return m==null?'':m<720?'morning':m<1020?'day':'evening';};
/* next date from a schedule; the year-end break is Division G's own, so other divisions are not paused */
function nextDate(schedule,recess){
 const s=String(schedule||''),days=daysIn(s);if(!days.length)return '';
 const wd=(days[0]+1)%7,today=todayISO(),base=dateOf(today),ord=[...s.matchAll(/\b(1st|2nd|3rd|4th|5th)\b/gi)].map(x=>parseInt(x[1],10));
 for(let k=0;k<4;k++){
  const d=new Date(base.getFullYear(),base.getMonth()+k,1),y=d.getFullYear(),m=d.getMonth(),all=[];
  for(let n=1;n<=daysInMonth(y,m);n++)if(new Date(y,m,n).getDay()===wd)all.push(n);
  const picked=/\blast\b/i.test(s)?[all[all.length-1]]:ord.length?ord.map(n=>all[n-1]).filter(Boolean):/\bevery\b/i.test(s)?all:[];
  const hit=picked.sort((a,b)=>a-b).map(n=>isoOf(y,m,n)).find(iso=>iso>=today&&!(recess&&divisionGYearEndClubRecess(iso)));
  if(hit)return hit;
 }
 return '';
}
function clubRows(){
 const map=district87ProfileMap();
 return district87DirectoryRows().map(row=>{
  const d=map[row.number]||null,own=row.division==='G'?clubByNumber(row.number):null;
  const schedule=String(d?.meetingSchedule||''),mode=district87ModeKey(d);
  const area=own?.area||(/^[A-Z]/i.test(row.area||'')?row.area:`${row.division}${row.area||''}`);
  return {row,d,own,number:row.number,name:row.name,division:row.division,area,schedule,mode,
   hub:district87SearchHub(row,d),online:mode==='ONLINE',zone:d?.timezone||'',next:nextDate(schedule,row.division==='G')};
 });
}
const placeText=x=>x.online?'Online':[x.hub&&x.hub!=='Online / District-wide'?x.hub.replace(/ Metro$/,''):'',x.mode==='HYBRID'?'online':''].filter(Boolean).join(' + ');
function filteredRows(all){
 const q=norm($('d87Search')?.value||''),hub=$('d87Hub')?.value||'',div=$('d87Division')?.value||'',areaKey=$('d87Area')?.value||'',mode=$('d87Mode')?.value||'';
 const rows=all.filter(x=>(!hub||x.hub===hub)
  &&(!div||(div==='OUTSIDE_G'?x.division!=='G':x.division===div))
  &&(!areaKey||`${x.division}:${x.row.area}`===areaKey)
  &&(!mode||x.mode===mode)
  &&(!state.days.size||daysIn(x.schedule).some(i=>state.days.has(i)))
  &&(!state.time||timeBand(x.schedule)===state.time)
  &&(!q||norm(`${x.number} ${x.name} Division ${x.division} Area ${x.row.area} ${x.hub} ${x.schedule} ${x.d?.publicLocation||''} ${x.d?.meetingMode||''} ${x.d?.restriction||''}`).includes(q)));
 const byName=(a,b)=>a.name.localeCompare(b.name);
 return rows.sort(state.sort==='az'?byName:(a,b)=>(a.next||'9999').localeCompare(b.next||'9999')||byName(a,b));
}
function cityOf(x){
 if(x.online||!x.d?.publicLocation)return null;
 const hay=String(x.d.publicLocation).toLowerCase();
 return DMAP_CITIES.find(c=>c.re.test(hay))||null;
}
function mapPreview(x){
 const city=cityOf(x);if(!city||!d87Data())return '';
 const f=d87Frame(city.lat,city.lon),w=220,h=110;
 return `<div class="cm-preview" role="img" aria-label="${H(city.label)} on the map">${d87Svg({x:f.x-w/2,y:f.y-h/2,w,h},'g')}<i></i><span>${H(city.label)}</span></div>`;
}
function detailHTML(x){
 if(!x)return '<p class="cm-empty">Choose a club to see when and where it meets.</p>';
 const d=x.d||{},charter=String(d.charterDate||'').match(/\b(19|20)\d\d\b/)?.[0];
 const fact=(k,v)=>v?`<dt>${k}</dt><dd>${v}</dd>`:'';
 const link=d.officialUrl?`<a href="${H(d.officialUrl)}" target="_blank" rel="noopener noreferrer">Club page on Toastmasters</a>`:'';
 return `<div class="cm-detail">
  <p class="cm-eyebrow">${H(`Area ${x.area} · Division ${x.division}`)}</p>
  <h2>${H(x.name)}</h2>
  <p class="cm-small">Club ${H(hdgClubNo(x.number))}${charter?` · chartered ${charter}`:''}</p>
  <dl>${fact('Meets',x.schedule?H(`${x.schedule}${x.zone?` ${x.zone}`:''}`):'Not on the public listing')}
   ${fact('Where',x.online?`Online${link?`<br>${link}`:''}`:H(d.publicLocation||''))}
   ${fact('Format',H(d.meetingMode||''))}${fact('Access',H(d.restriction||''))}
   ${fact('Phone',d.phone?`<a href="tel:${H(String(d.phone).replace(/[^+\d]/g,''))}">${H(d.phone)}</a>`:'')}</dl>
  ${x.d?'':'<p class="cm-note">Meeting details are not verified yet. Search the club number on Toastmasters Find a Club.</p>'}
  ${d.dataQualityNote?`<p class="cm-note">${H(d.dataQualityNote)}</p>`:''}
  ${mapPreview(x)}
  <div class="cm-actrow">
   ${x.next&&x.schedule?`<button type="button" class="ds-btn ds-m ds-pri" data-cm="ics-club" data-v="${H(x.number)}" aria-label="Add the next meeting to my calendar"><span>Next meeting · ${H(dayText(x.next))}</span></button>`:''}
   <span class="cm-grow"></span>
   ${x.own?ico('club','Club profile',`data-cm="club" data-v="${H(x.own.number)}"`):''}
   ${ico('open','Club page on Toastmasters',`data-cm="visit" data-v="${H(x.number)}"`)}
   ${ico('copy','Copy a guest invite',`data-cm="invite" data-v="${H(x.number)}"`)}
  </div></div>`;
}
function sheetBox(){
 let d=$('cmSheet');
 if(!d){
  d=document.createElement('dialog');d.id='cmSheet';d.setAttribute('aria-label','Club details');document.body.appendChild(d);
  d.addEventListener('cancel',e=>{e.preventDefault();closeSheet();});
  d.addEventListener('click',e=>{if(e.target===d)closeSheet();else onClick(e);});
 }
 return d;
}
const keepTip=into=>{const tip=$('dsTip');if(tip){tip.classList.remove('show');into.appendChild(tip);}};
function closeSheet(){
 const d=$('cmSheet'),was=state.sheet;state.sheet='';
 if(d?.open){keepTip(document.body);d.close();}
 if(was)document.querySelector(`#d87ExplorerResults [data-v="${CSS.escape(was)}"]`)?.focus({preventScroll:true});
}
function openSheet(x){
 const d=sheetBox();state.sheet=x.number;
 d.innerHTML=`<div class="cm-sheetin"><div class="cm-close">${ico('x','Close','data-cm="close"')}</div>${detailHTML(x)}</div>`;
 if(!d.open){d.showModal();keepTip(d);}
 d.querySelector('.cm-close button')?.focus({preventScroll:true});
}
function drawClubs(){
 const host=$('d87ExplorerResults');if(!host)return;
 const all=clubRows(),rows=filteredRows(all),q=($('d87Search')?.value||'').trim();
 const checked=all.map(x=>String(x.d?.verifiedAt||'').slice(0,10)).filter(x=>/^\d{4}-\d\d-\d\d$/.test(x)).sort().pop();
 $('cmClubSum').innerHTML=`<span><b>${all.length}</b> clubs in District 87</span><span><b>${all.filter(x=>x.division==='G').length}</b> in Division G</span><span><b>${all.filter(x=>x.online).length}</b> meet online</span><span class="cm-dim">From Toastmasters’ public Find a Club${checked?` · checked ${H(fmt(checked,{day:'numeric',month:'short',year:'numeric'}))}`:''}</span>`;
 const chosen=[[...state.days].sort().map(i=>DAYS[i].slice(0,3).replace(/^./,c=>c.toUpperCase())).join(', '),state.time].filter(Boolean).join(' ');
 $('d87ResultCount').textContent=`${plural(rows.length,'club')}${chosen?` · ${chosen}`:''}`;
 if(q&&rows.length===1)state.club=rows[0].number;
 if(!rows.some(x=>x.number===state.club))state.club=rows[0]?.number||'';
 const y=host.scrollTop;
 host.innerHTML=rows.map(x=>`<button type="button" class="cm-crow" data-cm="club-row" data-v="${H(x.number)}" aria-current="${!narrow()&&x.number===state.club}" style="--c:${x.own?toneOf(x.own.area):'var(--ds-border)'}">
   <span class="cm-txt"><b>${H(x.name)}</b><small>${H([x.schedule?`${x.next?fmt(x.next,{weekday:'short'}):''} ${meetingHours(x.schedule).start} ${zoneOf(x)}`.trim():'Meeting time not listed',placeText(x)].filter(Boolean).join(' · '))}</small></span>
   ${x.own?badge(x.own.area):`<span class="cm-badge">Div. ${H(x.division)}</span>`}</button>`).join('')||'<p class="cm-empty">No clubs match these filters.</p>';
 host.scrollTop=y;
 $('cmDetail').innerHTML=detailHTML(rows.find(x=>x.number===state.club));
 document.querySelectorAll('#cmDays button').forEach(b=>b.setAttribute('aria-pressed',String(state.days.has(Number(b.dataset.v)))));
 document.querySelectorAll('#cmTime button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===state.time)));
 document.querySelectorAll('#cmSort button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===state.sort)));
}
window.renderDistrict87Explorer=drawClubs;
function resetClubs(){
 state.days.clear();state.time='';
 resetDistrict87Explorer();drawClubs();
}
const clubRow=no=>clubRows().find(x=>x.number===no);

/* ---------- recognition ---------- */
const GOAL_NEED=[4,2,2,2,1,1,4,4];
const GOAL_WHAT=['Level 1 award','Level 2 award','more Level 2 award','Level 3 award','Level 4, path or DTM award','more Level 4, path or DTM award','new member','more new member'];
/* the closest goal still possible, from the DCP report's counts */
function nextGoal(p){
 if(!p||p.some(x=>x==null))return '';
 const met=i=>p[i]>=GOAL_NEED[i],open=[];
 GOAL_NEED.forEach((need,i)=>{
  if(met(i)||((i===2||i===5||i===7)&&!met(i-1)))return; /* "more" goals wait for the first one */
  open.push({gap:need-p[i],text:plural(need-p[i],GOAL_WHAT[i])});
 });
 /* the June–August officer training is over: that goal is only possible if it was met */
 if(p[8]>=4&&p[9]<4)open.push({gap:4-p[9],text:plural(4-p[9],'officer')+' still to train'});
 return open.sort((a,b)=>a.gap-b.gap)[0]?.text||'';
}
function standingOf(c){
 const rec=clubRecognition(c),official=clubOfficialRecognition(c),facts=hdgDcpFacts(c),level=official||(rec.level==='Not qualified'?'':rec.level);
 const missed=rec.cspStatus.state==='missed',steps=[];
 let group=level?0:!missed&&rec.goals>=3?1:2;
 if(missed)steps.push('not eligible this year: Success Plan deadline missed');
 else if(level){
  const target=level==='Distinguished'?['Select',7]:level==='Select Distinguished'?['President’s',9]:level==='President\'s Distinguished'?['Smedley',10]:null;
  if(target&&target[1]>rec.goals)steps.push(`${plural(target[1]-rec.goals,'more goal')} for ${target[0]}`);
 }else{
  if(!rec.standing)steps.push(plural(8-rec.members,'more member')+' to good standing');
  if(rec.goals<5){const g=nextGoal(facts?.progress);if(g)steps.push(g);}
  else if(rec.standing&&rec.members<20&&rec.net<3)steps.push(plural(Math.min(20-rec.members,3-rec.net),'more member'));
  if(!rec.csp)steps.push('Success Plan to confirm');
 }
 const pill=level?level.replace(/ Distinguished$/,''):rec.members<8?'below 8':rec.goals<5?`${rec.goals} of 5`:'almost';
 return {c,rec,level,group,pill,step:steps[0]||'',date:facts?.date||''};
}
const dots=n=>`<span class="cm-dots" role="img" aria-label="${n} of 10 goals">${Array.from({length:10},(_,i)=>`<i class="${i<n?'on':i===n?'next':''}"></i>`).join('')}</span>`;
function drawRecognition(){
 const host=$('communityRecognitionGrid');if(!host)return;
 const all=scopedClubsForRole().map(standingOf).sort((a,b)=>b.rec.goals-a.rec.goals||b.rec.members-a.rec.members);
 const groups=[['Distinguished or better','good','Distinguished or better'],['Close · within 2 goals','soon','close'],['Further away','mute','further away']];
 const date=all.map(x=>x.date).filter(Boolean).sort().pop();
 $('cmRecSum').innerHTML=groups.map(([,tone,word],i)=>`<span><b class="is-${tone}">${all.filter(x=>x.group===i).length}</b> ${word}</span>`).join('')+(date?`<span class="cm-dim">DCP report ${H(fmt(date,{day:'numeric',month:'short',year:'numeric'}))}</span>`:'');
 host.innerHTML=groups.map(([title,tone],i)=>{
  const list=all.filter(x=>x.group===i);
  return `<section class="cm-card cm-col"><h3 class="is-${tone}">${title}</h3>${list.map(x=>`<article style="--c:${toneOf(x.c.area)}">
    <button type="button" class="cm-rclub" data-dcp-detail="${H(x.c.number)}">
     <span class="cm-rhead"><b>${H(shortName(x.c))}</b><span class="cm-pill is-${tone}">${H(x.pill)}</span></span>
     ${dots(x.rec.goals)}
     <small>${H([`${x.rec.goals} of 10`,plural(x.rec.members,'member'),x.step?`next: ${x.step}`:''].filter(Boolean).join(' · '))}</small>
    </button></article>`).join('')||'<p class="cm-empty">No clubs here yet.</p>'}</section>`;
 }).join('');
}
window.renderCommunityRecognition=drawRecognition;

/* ---------- leaders ---------- */
function drawCouncil(){
 const host=$('communityCouncilDirectory');if(!host)return;
 ensureLeadershipTeams();
 const user=me(),scope=leadershipScopeForUser(user),areas=db.areas||[],clubs=db.clubs||[];
 const director=dashboardUserCatalog().division.name,code=db.settings?.divisionCode||'G';
 const team=ensureLeadershipTeams();
 const officers=(db.officerRecords||[]).filter(o=>!officerIsPast(o));
 const today=dateOf(todayISO()),year=today.getMonth()>=6?today.getFullYear():today.getFullYear()-1;
 const person=(name,sub,mark,area,extra='')=>`<li class="cm-person"><span class="cm-face" ${area?`style="--c:${toneOf(area)}"`:''} aria-hidden="true">${H(initials(name))}</span>
   <span class="cm-txt"><span><b>${H(name)}</b> ${mark}</span><small>${H(sub)}</small></span>${extra}</li>`;
 const leaders=[person(director,`Division Director · ${plural(clubs.length,'club')}`,`<span class="cm-badge">${H(code)}</span>`,'')]
  .concat(areas.map(a=>person(String(a.director||'').trim()||'Not assigned',`Area Director · ${plural(clubs.filter(c=>c.area===a.code).length,'club')}`,badge(a.code),a.code))).join('');
 const mine=x=>scope&&x.scopeType===scope.scopeType&&x.scope===scope.scope;
 const support=team.map(x=>person(x.name,x.role,x.scopeType==='area'?badge(x.scope):`<span class="cm-badge">${H(x.scope)}</span>`,x.scopeType==='area'?x.scope:'',
  mine(x)?ico('x',`Remove ${x.name} from the team`,`data-cm="unappoint" data-v="${H(x.id)}"`):'')).join('');
 const canDirectory=!isMember()&&!!document.querySelector('.nav [data-tab="officers"]');
 const officer=(c,role)=>officers.find(o=>norm(o.clubNumber)===norm(c.number)&&o.role===role);
 const clubList=`<details class="cm-card cm-officers"><summary>Club officers · President, VPE, VPM</summary><ul>${clubs.map(c=>{
   const people=[['President','Club President'],['VPE','Club VP Education'],['VPM','Club VP Membership']].map(([k,r])=>[k,officer(c,r)]).filter(x=>x[1]);
   return people.length?`<li><b>${H(shortName(c))}</b> ${badge(c.area)}<small>${H(people.map(([k,o])=>`${k}: ${o.name}`).join(' · '))}</small></li>`:'';
  }).join('')}</ul></details>`;
 host.innerHTML=`<div class="cm-sum"><span>Division ${H(code)} ${year}–${String(year+1).slice(2)} team</span><span><b>${areas.length+1}</b> Division and Area leaders</span><span><b>${team.length}</b> support team</span><span><b>${officers.length}</b> club officers</span>
   ${canDirectory?`<button type="button" class="ds-btn ds-m ds-quiet" data-cm="tab" data-v="officers">${svg('open')}<span>Directory · Officers</span></button>`:''}</div>
  <div class="cm-leaders">
   <section class="cm-card"><h3>Division and Area leaders</h3><ul>${leaders}</ul></section>
   <section class="cm-card"><div class="cm-cardhead"><h3>Support team</h3>${scope?`<button type="button" class="ds-btn ds-m ds-pri" data-cm="appoint">${svg('plus')}<span>Appoint</span></button>`:''}</div>
    <ul>${support||'<li class="cm-empty">No support team appointed yet.</li>'}</ul></section>
  </div>${canDirectory?'':clubList}`;
}
window.renderCommunityCouncil=drawCouncil;

/* ---------- the app's draw calls ---------- */
window.renderCommunityCalendar=drawCalendarCard;
window.renderCommunityEvents=drawSide;
window.setCommunityEventsView=function(view){
 state.chosen=true;
 state.view=view==='map'?'map':view==='month'||view==='week'||view==='list'?view:state.view==='map'?state.home:state.view;
 if(state.view!=='map')state.home=state.view;
 communityEventsView=state.view==='map'?'map':'calendar';
 drawCalendarCard();
};

/* ---------- clicks ---------- */
function openMeeting(no){
 const c=clubByNumber(no),m=c&&nextMeeting(c),rec=c&&rosterFor(c,m);
 showCommunityPanel('meetings');
 if(rec)window.selectCommunityAgendaMeeting?.(rec.id);
 else{const s=$('agendaImportClub');if(s&&c){const o=[...s.options].find(x=>norm(x.value)===norm(c.number));if(o){s.value=o.value;s.dispatchEvent(new Event('change',{bubbles:true}));}}}
 window.scrollTo({top:0,behavior:'instant'});
}
const eventAt=v=>{const i=v.lastIndexOf(':');return (shown.get(v.slice(0,i))||[])[Number(v.slice(i+1))];};
function onClick(e){
 const b=e.target.closest?.('[data-cm]');if(!b||b.tagName==='SELECT')return;
 const act=b.dataset.cm,v=b.dataset.v||'';
 if(act==='view')setCommunityEventsView(v);
 else if(act==='type'){state.type=v;drawCalendarCard();drawSide();}
 else if(act==='zone')setCommunityTimezone(v);
 else if(act==='step')step(Number(v));
 else if(act==='today')goToday();
 else if(act==='earlier'){state.earlier=!state.earlier;drawCalendarCard();$('cmBody').querySelector('[data-cm="earlier"]')?.focus();}
 else if(act==='ics-all')downloadDivisionCalendar();
 else if(act==='pptx')exportCommunityCalendarPptx();
 else if(act==='special')addSpecial();
 else if(act==='event'){const ev=eventAt(v);if(ev)window.hdgCalEvent(ev,Number(ev.iso.slice(0,4)),Number(ev.iso.slice(5,7))-1);}
 else if(act==='day'){const list=shown.get(v)||[],d=dateOf(v);window.hdgCalDay(d.getDate(),d.getFullYear(),d.getMonth(),list);}
 else if(act==='ics-special')downloadSpecialMeetingIcs(v);
 else if(act==='ics-event'){const list=v==='TLI'?db.tlis:db.contests,r=(list||[]).find(x=>(x.name||x.title||'Contest')===b.dataset.t);if(r)downloadCommunityEvent(v,r.id);}
 else if(act==='delete')deleteSpecialMeeting(v);
 else if(act==='club'){if(state.sheet)closeSheet();openClubDirectory(v);}
 else if(act==='club-show'){state.myClub=v;drawSide();$('cmSide').querySelector('[data-cm="club-pick"]')?.focus();}
 else if(act==='take'){const p=cardClub(soonest(calendarScopedClubsForRole()));if(p?.m)copyText(signMessage(v,p.m,signName()),'Copied');}
 else if(act==='pick')pickRole();
 else if(act==='meeting')openMeeting(v);
 else if(act==='ics-next'){const c=clubByNumber(v),m=c&&nextMeeting(c);if(m)saveIcs({title:`${m.title} — meeting`,date:m.source,start:clock24(m.start),end:clock24(m.end),location:isOnline(m.mode)?'Online':m.place,timezone:m.srcZone,ianaTimezone:IANA[m.srcZone]},`next-${norm(v)}`);}
 else if(act==='tab')openTab(v);
 else if(act==='club-row'){state.club=v;if(narrow()){const x=clubRow(v);if(x)openSheet(x);}else drawClubs();}
 else if(act==='close')closeSheet();
 else if(act==='day-filter'){const i=Number(v);state.days.has(i)?state.days.delete(i):state.days.add(i);drawClubs();}
 else if(act==='time-filter'){state.time=state.time===v?'':v;drawClubs();}
 else if(act==='sort'){state.sort=v;drawClubs();}
 else if(act==='reset')resetClubs();
 else if(act==='find')district87OpenFindAClub();
 else if(act==='visit')district87VisitClub(v);
 else if(act==='ics-club'){const x=clubRow(v);if(x){const t=meetingHours(x.schedule),zone=x.zone;saveIcs({title:`${x.name} — meeting`,date:x.next,start:clock24(t.start),end:clock24(t.end),location:x.online?'Online':x.d?.publicLocation,timezone:zone,ianaTimezone:x.d?.ianaTimezone||IANA[zone]},`club-${norm(v)}`);}}
 else if(act==='invite'){const x=clubRow(v);if(x)copyText([`Come and visit ${x.name}!`,x.schedule?`We meet ${x.schedule}${x.zone?` ${x.zone}`:''}.`:'',x.online?'We meet online.':x.d?.publicLocation?`Venue: ${x.d.publicLocation}`:'',x.d?.officialUrl||''].filter(Boolean).join('\n'),'Invite copied');}
 else if(act==='appoint')appoint();
 else if(act==='unappoint'){removeLeadershipTeamMember(v);drawCouncil();}
}
const root=$('community');
root.addEventListener('click',onClick);
root.addEventListener('change',e=>{
 if(e.target.dataset?.cm==='club-pick'){state.myClub=e.target.value;drawSide();$('cmSide').querySelector('[data-cm="club-pick"]')?.focus();}
});

/* ---------- start ---------- */
$('cmViews').innerHTML=[['month','Month'],['week','Week'],['list','List'],['map','Map','communityViewMap']].map(([v,l,id])=>`<button type="button" ${id?`id="${id}"`:''} data-cm="view" data-v="${v}" aria-pressed="${v===state.view}">${l}</button>`).join('');
$('cmTypes').innerHTML=[['','All'],['Club meeting','Meetings'],['TLI','TLI'],['Contest','Contests']].map(([v,l])=>`<button type="button" data-cm="type" data-v="${v}" aria-pressed="${v===state.type}">${l}</button>`).join('');
$('cmPrev').innerHTML=ico('prev','Previous','data-cm="step" data-v="-1"');
$('cmNext').innerHTML=ico('next','Next','data-cm="step" data-v="1"');
$('cmTools').innerHTML=ico('ics','Download Division calendar (.ics)','data-cm="ics-all"')+ico('deck','Export this month as editable slides (PPTX)','data-cm="pptx"')+`<span id="cmAddSpecial">${ico('plus','Add a special meeting','data-cm="special"','ds-pri')}</span>`;
$('cmFilterIcon').innerHTML=svg('filter');
$('cmDays').innerHTML=DAYS.map((d,i)=>`<button type="button" data-cm="day-filter" data-v="${i}" aria-pressed="false" aria-label="${d[0].toUpperCase()+d.slice(1)}">${d[0].toUpperCase()}</button>`).join('');
$('cmReset').innerHTML=ico('reset','Reset filters','data-cm="reset"');
/* global search fills the box from code; the day and time filters must not hide what it asked for */
$('d87Search').addEventListener('input',e=>{if(!e.isTrusted&&(state.days.size||state.time)){state.days.clear();state.time='';drawClubs();}});
/* Delete for a special meeting, with the same limits as today's deleteSpecialMeeting */
window.hdgSpecialDelete=e=>{
 if(!e.special||!e.specialId||e.communityEvent||isMember())return null;
 const rows=()=>db.database?.specialMeetings||[],s=rows().find(x=>x.id===e.specialId),user=me();
 if(!s||(user.role==='area-director'&&specialMeetingClub(s.clubNumber)?.area!==user.area))return null;
 return ()=>{
  const before=rows().length;deleteSpecialMeeting(s.id);
  if(rows().length<before){document.querySelector('#v682Sheet .v682-x')?.click();drawCalendarCard();drawSide();toast('Deleted');}
 };
};
document.addEventListener('click',e=>{const pop=$('community')?.querySelector('details.cm-pop[open]');if(pop&&!pop.contains(e.target))pop.open=false;});
/* rosters are pasted on the Meetings tab, so redraw when the tab is opened again */
const showPanel=window.showCommunityPanel;
window.showCommunityPanel=function(panel){
 const result=showPanel.apply(this,arguments);
 if(panel==='events'){drawCalendarCard();drawSide();}
 return result;
};
function drawAll(){
 [drawCalendarCard,drawSide,drawClubs,drawRecognition,drawCouncil].forEach(f=>{try{f();}catch(e){console.error('v766',e);}});
}
if(narrow())$('cmFilters').open=false;
drawAll();
window.addEventListener('load',drawAll,{once:true});
matchMedia('(max-width:820px)').addEventListener('change',()=>{
 if(!state.chosen){state.view=state.home=narrow()?'list':'month';drawCalendarCard();}
 $('cmFilters').open=!narrow();
 if(!narrow())closeSheet();drawClubs();
});
})();
