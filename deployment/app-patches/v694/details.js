/* v682: two features from the iPhone app (owner request 8 December 2026).
   - Event details: tapping a calendar event opens a sheet with the date, the time in the calendar's zone and in the
     device's own zone, the place with an Open in Maps button, the online link, the person in charge, notes, and
     Add to calendar / Club profile. "+N more" lists the whole day.
   - Overview figures explain themselves: tapping a figure (Clubs, Active memberships, TI payments, Mar 27 secured,
     Good standing, Suspension risk) shows what it counts and the clubs behind it; each club opens its profile. */
/* v692: the Overview figure sheets restyled after the iPhone app (see the v692 note below). */
(function(){
'use strict';
if(window.__hdgV682)return;window.__hdgV682=true;
const H=v=>String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const G=name=>{try{const f=window[name];return typeof f==='function'?f:null;}catch(_){return null;}};
const D=()=>{try{return typeof db!=='undefined'&&db?db:null;}catch(_){return null;}};
const num=v=>{const x=Number(v);return isFinite(x)?x:0;};
const pc=(a,b)=>b>0?Math.round(a/b*100):0;
const norm=v=>String(v||'').replace(/\D/g,'').replace(/^0+/,'');
const ZONE={WIB:420,WITA:480,WIT:540};

/* ---------- shared sheet ---------- */
let sheet=null,lastFocus=null;
function ensureSheet(){
 if(sheet)return sheet;
 sheet=document.createElement('div');sheet.id='v682Sheet';sheet.hidden=true;
 sheet.innerHTML='<div class="v682-back" data-v682-close></div><div class="v682-panel" role="dialog" aria-modal="true" aria-labelledby="v682Title"><div class="v682-grab" aria-hidden="true"></div><button type="button" class="v682-x" data-v682-close aria-label="Close">✕</button><div class="v682-body"></div></div>';
 document.body.appendChild(sheet);
 sheet.addEventListener('click',e=>{
  if(e.target.closest('[data-v682-close]')){close();return;}
  const ev=e.target.closest('[data-v682-ev]');if(ev){const [d,j]=ev.dataset.v682Ev.split(':').map(Number);openEvent(shownFor(d)[j],d);return;}
  const club=e.target.closest('[data-v682-club]');if(club){const no=club.dataset.v682Club;close();openClubProfile(no);return;}
  const act=e.target.closest('[data-v682-act]');if(act&&actions[act.dataset.v682Act]){actions[act.dataset.v682Act]();}
 });
 sheet.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close();}
  if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-v682-club],[data-v682-ev]')){e.preventDefault();e.target.click();}});
 /* swipe down to close on phones */
 let y0=null;const panel=sheet.querySelector('.v682-panel');
 panel.addEventListener('touchstart',e=>{y0=panel.querySelector('.v682-body').scrollTop<=0?e.touches[0].clientY:null;},{passive:true});
 panel.addEventListener('touchmove',e=>{if(y0===null)return;const dy=e.touches[0].clientY-y0;if(dy>0)panel.style.transform=`translateY(${dy}px)`;},{passive:true});
 panel.addEventListener('touchend',e=>{if(y0===null)return;const dy=(e.changedTouches[0]||{}).clientY-y0;panel.style.transform='';y0=null;if(dy>90)close();});
 return sheet;
}
let actions={};
function show(html,acts){
 ensureSheet();actions=acts||{};
 sheet.querySelector('.v682-body').innerHTML=html;sheet.querySelector('.v682-body').scrollTop=0;
 if(sheet.hidden){lastFocus=document.activeElement;}
 sheet.hidden=false;document.documentElement.classList.add('v682-open');
 setTimeout(()=>sheet.querySelector('.v682-x').focus(),0);
}
function close(){if(!sheet||sheet.hidden)return;sheet.hidden=true;document.documentElement.classList.remove('v682-open');try{lastFocus&&lastFocus.focus&&lastFocus.focus();}catch(_){}}
function openClubProfile(no){
 const f=G('openClubDirectory');if(f&&f(no)!==false)return;
 const d=D(),c=d&&(d.clubs||[]).find(x=>norm(x.number)===norm(no));if(c&&G('openClub'))G('openClub')(c.id);
}

/* ---------- calendar: remember what each tile shows ---------- */
const months=new Map();
function wrapCalendar(){
 const base=G('communityCalendarEventsForMonth'),render=G('renderCommunityCalendar');
 if(!base||!render||base.__v682)return !!(base&&base.__v682);
 const ev=function(year,month){const r=base.apply(this,arguments);try{months.set(year+'-'+month,r);}catch(_){}return r;};
 ev.__v682=true;window.communityCalendarEventsForMonth=ev;try{communityCalendarEventsForMonth=ev;}catch(_){}
 const rd=function(){const r=render.apply(this,arguments);try{annotate();}catch(e){console.warn('v682 calendar',e);}return r;};
 rd.__v682=true;window.renderCommunityCalendar=rd;try{renderCommunityCalendar=rd;}catch(_){}
 try{annotate();}catch(_){}
 return true;
}
function cursor(){try{return typeof communityCalendarCursor!=='undefined'?communityCalendarCursor:null;}catch(_){return null;}}
let shownMonth=null;
function annotate(){
 const grid=document.getElementById('communityCalendarGrid'),cur=cursor();if(!grid||!cur)return;
 const y=cur.getFullYear(),m=cur.getMonth();
 let items=months.get(y+'-'+m);
 if(!items){const f=G('communityCalendarEventsForMonth');items=f?f(y,m):[];}
 const sort=G('divisionGCalendarEventSort');
 const byDay=new Map();items.forEach(e=>{if(!byDay.has(e.day))byDay.set(e.day,[]);byDay.get(e.day).push(e);});
 if(sort)byDay.forEach(l=>l.sort(sort));
 shownMonth={y,m,byDay};
 [...grid.querySelectorAll('.community-calendar-day:not(.muted-month)')].forEach((cell,i)=>{
  const day=i+1;
  cell.querySelectorAll('.community-calendar-event').forEach((t,j)=>{t.dataset.v682=day+':'+j;t.setAttribute('role','button');t.tabIndex=0;t.removeAttribute('title');});
  const more=cell.querySelector('.community-calendar-more');if(more){more.dataset.v682Day=day;more.setAttribute('role','button');more.tabIndex=0;}
 });
}
function shownFor(day){return (shownMonth&&shownMonth.byDay.get(day))||[];}
function fire(target){
 const t=target.closest&&target.closest('.community-calendar-event[data-v682]');
 if(t){const [d,j]=t.dataset.v682.split(':').map(Number);const e=shownFor(d)[j];if(e){openEvent(e,d);return true;}}
 const more=target.closest&&target.closest('.community-calendar-more[data-v682-day]');
 if(more){openDay(+more.dataset.v682Day);return true;}
 return false;
}
document.addEventListener('click',e=>{if(fire(e.target)){e.preventDefault();e.stopPropagation();}},true);
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target&&e.target.matches&&e.target.matches('.community-calendar-event[data-v682],.community-calendar-more[data-v682-day]')){if(fire(e.target)){e.preventDefault();e.stopPropagation();}}},true);

/* ---------- event details ---------- */
function isoOf(day){const {y,m}=shownMonth;return `${y}-${String(m+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;}
const longDate=iso=>{const d=new Date(iso+'T12:00:00');return d.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'});};
function minutes(v){const f=G('parseClockMinutes');if(f){const r=f(v);return r==null?null:r;}const m=String(v||'').match(/(\d{1,2})[:.](\d{2})\s*(AM|PM)?/i);if(!m)return null;let h=+m[1]%12;if(/pm/i.test(m[3]||''))h+=12;else if(!m[3])h=+m[1];return h*60+ +m[2];}
function clock(mins){const f=G('formatClock12');if(f)return f(mins);const h=Math.floor(mins/60),mm=mins%60;return `${(h%12)||12}:${String(mm).padStart(2,'0')} ${h<12?'AM':'PM'}`;}
/* The same moment on this device's clock, when its zone differs from the calendar's. */
function yourTime(time,zone,iso){
 const start=minutes(time),off=ZONE[zone];if(start==null||off==null)return '';
 const local=-new Date(iso+'T12:00:00').getTimezoneOffset();if(local===off)return '';
 let t=start+(local-off),shift=0;while(t<0){t+=1440;shift--;}while(t>=1440){t-=1440;shift++;}
 const gmt='GMT'+(local>=0?'+':'-')+Math.floor(Math.abs(local)/60)+(Math.abs(local)%60?':'+String(Math.abs(local)%60).padStart(2,'0'):'');
 return `${clock(t)}${shift?` (${shift>0?'next':'previous'} day)`:''} your time · ${gmt}`;
}
function findRecord(e,day){
 const d=D();if(!d)return null;
 const list=e.kind==='TLI'?d.tlis:e.kind==='Contest'?d.contests:null;if(!list)return null;
 const iso=isoOf(day);
 const near=r=>r.date&&Math.abs((new Date(r.date+'T12:00:00')-new Date(iso+'T12:00:00'))/864e5)<=1;
 return list.find(r=>(r.name||r.title)===e.title&&near(r))||list.find(r=>(r.name||r.title)===e.title)||null;
}
function special(e){const d=D();return e.specialId&&d?((d.database&&d.database.specialMeetings)||[]).find(s=>s.id===e.specialId)||null:null;}
const URLRE=/https?:\/\/[^\s"'<>)]+/i;
function onlineLink(...vals){for(const v of vals){if(v&&typeof v==='object'){for(const x of Object.values(v)){if(typeof x==='string'){const m=x.match(URLRE);if(m&&!/toastmasters\.org|instagram|facebook|maps\.|goo\.gl\/maps/i.test(m[0]))return m[0];}}}else{const m=String(v||'').match(URLRE);if(m)return m[0];}}return '';}
const online=mode=>/online/i.test(String(mode||''))&&!/hybrid|option/i.test(String(mode||''));
function row(icon,label,html){return html?`<div class="v682-row"><span class="v682-ic" aria-hidden="true">${icon}</span><div><small>${H(label)}</small><div>${html}</div></div></div>`:'';}
function openEvent(e,day){
 if(!e)return;
 const d=D()||{};const iso=isoOf(day);
 const club=e.clubNumber?(d.clubs||[]).find(c=>norm(c.number)===norm(e.clubNumber)):null;
 const p=club?((G('publicClubProfile')||(c=>c.publicProfile||{}))(club)||{}):{};
 const rec=findRecord(e,day),sp=special(e);
 const zone=e.timezone||((G('communityDisplayTimezone')||(()=>'WITA'))());
 const kind=e.kind==='Club meeting'?(e.communityEvent?'Community event':e.special?'Special meeting':e.extraSeries?'Meeting series':'Club meeting'):e.kind;
 const end=e.endTime||(rec&&rec.end&&G('displayEventTime')?G('displayEventTime')(rec.end,(G('eventTimezoneInfo')||(()=>({alias:zone})))(rec).alias).time:'');
 let live=false;try{const f=G('communityMeetingLiveInfo');live=e.kind==='Club meeting'&&f?f(e,shownMonth.y,shownMonth.m,zone).live:false;}catch(_){}
 const recurring=e.kind==='Club meeting'&&!e.special?(()=>{const f=G('meetingRecurrenceLabel');const sched=e.extraSeries?((p.extraSchedules||[]).find(x=>(x.title||'')===e.title)||{}).schedule:p.meetingSchedule;return f&&sched?f(sched):'';})():'';
 const mode=e.mode||(rec&&rec.mode)||'';
 let place='',placeTitle='';
 if(rec){placeTitle=rec.venue&&rec.venue!=='TBA'?rec.venue:'';place=[placeTitle,rec.city,rec.island].filter(Boolean).join(', ');if(!placeTitle&&!rec.city)place='';}
 else if(sp||e.special){place=e.venue||(sp&&sp.venue)||'';}
 if(!place&&club){const f=G('clubVenueParts');if(e.seriesLocation&&e.extraSeries)place=e.seriesLocation;else if(f){const v=f(club,p);place=[v.title,v.detail].filter(Boolean).join(', ');}}
 const isOnline=online(mode)||/^online/i.test(place);
 const link=onlineLink(sp&&sp.notes,e.notes,e.seriesNotes,place,p);
 const maps=!isOnline&&place&&!/not (available|listed)/i.test(place)?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(place+(club&&club.city&&!place.includes(club.city)?', '+club.city:'')):'';
 const people=[];
 if(rec&&rec.lead)people.push(['Lead',rec.lead]);
 if(rec&&rec.chair)people.push(['Contest chair',rec.chair]);
 if(rec&&rec.chiefJudge)people.push(['Chief judge',rec.chiefJudge]);
 if(rec&&rec.owner&&!rec.chair)people.push(['Organised by',rec.owner]);
 if(club&&!rec){try{(G('clubLeadershipSummary')?G('clubLeadershipSummary')(club):[]).slice(0,2).forEach(o=>people.push([o.role.replace(/^Club /,''),o.name]));}catch(_){}}
 /* TLI and contest notes are leaders' working notes (attendance and so on): not shown here. */
 const notes=(sp&&sp.notes)||e.notes||e.seriesNotes||'';
 /* the event's own zone (e.g. a Surabaya club on WIB while the calendar shows WITA) */
 let srcZone='';try{srcZone=rec?(G('eventTimezoneInfo')?G('eventTimezoneInfo')(rec).alias:''):club?(G('clubTimezoneInfo')?G('clubTimezoneInfo')(club,p).alias:''):(sp&&sp.timezone)||'';}catch(_){}
 let local='';if(srcZone&&srcZone!==zone&&e.time&&G('convertClock')){try{const c=G('convertClock')(e.time,zone,srcZone);local=`${c.time} ${srcZone} at the venue`;}catch(_){}}
 const timeHTML=e.time?`<b>${H(e.time)}${end?' – '+H(end):''}</b> ${H(zone)}${live?' <span class="v682-live">LIVE</span>':''}${local?`<br><span class="v682-mut">${H(local)}</span>`:''}${(()=>{const y=yourTime(e.time,zone,iso);return y?`<br><span class="v682-mut">${H(y)}</span>`:'';})()}`:'<span class="v682-mut">Time to be announced</span>';
 const ics=rec&&rec.date&&G('downloadCommunityEvent')?()=>G('downloadCommunityEvent')(e.kind,rec.id):sp&&G('downloadSpecialMeetingIcs')?()=>G('downloadSpecialMeetingIcs')(sp.id):null;
 const acts={};
 const btns=[];
 if(maps)btns.push(`<a class="v682-btn" href="${H(maps)}" target="_blank" rel="noopener noreferrer">📍 Open in Maps</a>`);
 if(link)btns.push(`<a class="v682-btn" href="${H(link)}" target="_blank" rel="noopener noreferrer">🔗 Join online</a>`);
 if(ics){acts.ics=ics;btns.push('<button type="button" class="v682-btn" data-v682-act="ics">📅 Add to calendar</button>');}
 if(club)btns.push(`<button type="button" class="v682-btn" data-v682-club="${H(club.number)}">Club profile ›</button>`);
 const sub=e.special?e.specialTitle:e.extraSeries?e.parentClubName:rec&&rec.type?rec.type:'';
 show(`<div class="v682-kicker"><span class="v682-chip k-${H(String(e.kind).toLowerCase().replace(/\W+/g,'-'))}">${H(kind)}</span>${rec&&rec.status?`<span class="v682-chip">${H(rec.status)}</span>`:''}</div>
  <h2 id="v682Title">${H(e.title)}</h2>${sub?`<p class="v682-sub">${H(sub)}</p>`:''}
  <div class="v682-rows">
   ${row('🗓','When',`${H(longDate(iso))}${recurring?`<br><span class="v682-mut">${H(recurring)}</span>`:''}`)}
   ${row('🕒','Time',timeHTML)}
   ${row(isOnline?'💻':'📍',isOnline?'Online':'Where',place?H(place):'')}
   ${row('🎙','Format',mode?H(mode):'')}
   ${row('👤','In charge',people.map(([r,n])=>`<b>${H(n)}</b> <span class="v682-mut">${H(r)}</span>`).join('<br>'))}
   ${row('📝','Notes',notes?H(notes).replace(/\n/g,'<br>'):'')}
   ${e.area?row('🧭','Area',H(e.area)):''}
  </div>
  ${btns.length?`<div class="v682-actions">${btns.join('')}</div>`:''}`,acts);
}
function openDay(day){
 const list=shownFor(day);
 show(`<div class="v682-kicker"><span class="v682-chip">${list.length} events</span></div><h2 id="v682Title">${H(longDate(isoOf(day)))}</h2>
  <div class="v682-list">${list.map((e,j)=>`<div class="v682-li" role="button" tabindex="0" data-v682-ev="${day}:${j}"><span class="v682-li-t">${H(e.time||'TBA')}</span><span><b>${H(e.title)}</b><small>${H(e.special?e.specialTitle:e.kind==='Club meeting'?(e.mode||'Club meeting'):e.kind)}</small></span><span aria-hidden="true">›</span></div>`).join('')}</div>`);
}

/* ---------- overview figures explain themselves ---------- */
function fn(name,...a){const f=G(name);try{return f?f(...a):undefined;}catch(_){return undefined;}}
/* v692 (owner request 9 December 2026): figure sheets follow the iPhone app's drill-down: a summary card
   (icon, figure, what it means) and grouped club lists, one row per club: status dot, name, note, value, chevron. */
const TONE={green:'#4fcc97',gold:'#f2b94b',red:'#ff8f84',cyan:'#5ac8fa',blue:'#8fbcff'};
const ICON={
 building:'<path d="M4 21V5l8-3 8 3v16M9 21v-4h6v4M8 8h2M14 8h2M8 12h2M14 12h2"/>',
 people:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c2.9.3 5 2.6 5 5.8"/>',
 receipt:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3"/>',
 cycle:'<path d="M20 11a8 8 0 0 0-14.6-4.5M4 4v3h3M4 13a8 8 0 0 0 14.6 4.5M20 20v-3h-3"/>',
 shield:'<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
 warn:'<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>'};
function card(label,value,line,desc,tone,icon){const t=TONE[tone]||TONE.blue;
 return `<h2 id="v682Title">${H(label)}</h2><div class="v692-card" style="--tone:${t}"><div class="v692-card-top"><span class="v692-ic" aria-hidden="true"><svg viewBox="0 0 24 24">${ICON[icon]||ICON.building}</svg></span><b class="v692-val">${H(value)}</b></div><div class="v692-line">${line}</div><p class="v692-desc">${desc}</p></div>`;}
function section(title,tone,rows,empty){const t=TONE[tone]||TONE.blue;
 return `<div class="v692-sec" style="--tone:${t}"><span class="v692-sec-dot"></span><b>${H(title)}</b><small>${rows.length?`${rows.length} ${rows.length===1?'club':'clubs'} · tap one for its page`:''}</small></div>`+
  (rows.length?`<div class="v692-list">${rows.join('')}</div>`:`<p class="v692-empty">${H(empty||'No clubs match.')}</p>`);}
function item(c,value,note,flagTone){const t=flagTone?TONE[flagTone]:'';
 return `<div class="v692-row${t?' is-flag':''}"${t?` style="--tone:${t}"`:''} data-v682-club="${H(c.number)}" role="button" tabindex="0"><span class="v692-dot" aria-hidden="true"></span><span class="v692-name"><b>${H(c.name)}</b><small>${note}</small></span><span class="v692-v">${value}</span><span class="v692-chev" aria-hidden="true">›</span></div>`;}
function plain(name,value,note){return `<div class="v692-row is-static"><span class="v692-dot" aria-hidden="true"></span><span class="v692-name"><b>${H(name)}</b><small>${note}</small></span><span class="v692-v">${value}</span><span class="v692-chev"></span></div>`;}
const area=c=>'Area '+H(c.area||'—');
const members=c=>num(fn('currentClubMemberCount',c));
const secured=c=>num(fn('mar27SecuredCount',c));
const susp=c=>fn('suspensionAssessment',c)||{};
function explain(label){
 const d=D();if(!d)return;const clubs=(d.clubs||[]).slice();const min=num(d.settings&&d.settings.goodStandingMin)||8; /* the app's own setting; 8 when unset */
 const L=label.toLowerCase();
 const byName=(a,b)=>String(a.name).localeCompare(b.name);
 const byArea=(a,b)=>String(a.area).localeCompare(b.area)||byName(a,b);
 const m=n=>`${n} ${n===1?'member':'members'}`;
 if(L==='clubs'){
  const baseClubs=num(d.settings&&d.settings.divisionBaseClubs)||clubs.length;
  const st=c=>{const s=susp(c);return s.risk?['Suspension risk','red']:s.recoveryNeeded?['Recovery','gold']:['Good standing',''];};
  const flagged=clubs.filter(c=>st(c)[1]).sort(byArea),rest=clubs.filter(c=>!st(c)[1]).sort(byArea);
  return show(card('Clubs',clubs.length,`${clubs.length} of ${baseClubs} base clubs tracked`,'Every Division G club in the club list, from the Toastmasters club import. The base is the number of clubs on 1 July.','blue','building')+
   section('Needs attention','gold',flagged.map(c=>item(c,m(members(c)),`${st(c)[0]} · ${area(c)}`,st(c)[1])),'Every club is in good standing.')+
   section('In good standing','green',rest.map(c=>item(c,m(members(c)),area(c)))));
 }
 if(L==='active memberships'){
  const now=clubs.reduce((s,c)=>s+members(c),0),base=clubs.reduce((s,c)=>s+num(c.baseMembers),0),net=now-base;
  const ch=c=>members(c)-num(c.baseMembers);
  return show(card('Active memberships',now,`${net>=0?'+':''}${net} compared with ${base} on 1 July (${pc(now,base)}%)`,"Members on each club's current roster, from the latest membership import. A member of two clubs counts in both. The 1 July base is each club's paid membership at the start of the year. Clubs below their base come first.",'cyan','people')+
   section('Clubs · now / 1 July','cyan',clubs.sort((a,b)=>ch(a)-ch(b)||byName(a,b)).map(c=>{const x=ch(c);return item(c,`${members(c)}/${num(c.baseMembers)}`,`${x>0?'+':''}${x} since 1 July · ${area(c)}`,x<0?'gold':'');})));
 }
 if(L==='ti payments ytd'){
  const snap=fn('tiMembershipPaymentsSnapshot')||{};const dv=snap.division||{};const src=fn('tiPaymentSourceLabel')||'Official Toastmasters dashboard';
  const parts=[['Late',dv.late],['October',dv.oct],['April',dv.apr],['New',dv.new],['Charter',dv.charter]].filter(x=>x[1]!=null);
  const areas=Object.entries(snap.areas||{}).sort((a,b)=>a[0].localeCompare(b[0]));
  return show(card('TI payments YTD',dv.total??'—',`${dv.renewalTotal??0} renewal payments · ${dv.new??0} new`,`Membership payments Toastmasters International has recorded this program year (1 July to 30 June). Unlike Active memberships, a member who renews twice counts twice. Source: ${H(src)}.`,'blue','receipt')+
   (parts.length?`<div class="v692-split">${parts.map(([k,v])=>`<div><b>${num(v)}</b><small>${H(k)}</small></div>`).join('')}</div>`:'')+
   (areas.length?`<div class="v692-sec" style="--tone:${TONE.blue}"><span class="v692-sec-dot"></span><b>By Area</b><small></small></div><div class="v692-list">${areas.map(([a,v])=>plain('Area '+a,num(v.total),`${num(v.renewalTotal)} renewals · ${num(v.new)} new`)).join('')}</div>`:''));
 }
 if(L.startsWith('mar 27')||L.startsWith('mar 2027')){
  const tot=clubs.reduce((s,c)=>s+secured(c),0),base=clubs.reduce((s,c)=>s+num(c.baseMembers),0);
  return show(card(label,tot,`${tot} of ${base} on the 1 July base (${pc(tot,base)}%)`,"Members already paid through 31 March 2027: renewed in the October cycle or joined since, compared with each club's 1 July membership. Clubs that still need members to match their 1 July number come first.",'green','cycle')+
   section('Clubs · secured / 1 July','green',clubs.sort((a,b)=>pc(secured(a),num(a.baseMembers))-pc(secured(b),num(b.baseMembers))||byName(a,b)).map(c=>{const s=secured(c),b=num(c.baseMembers),left=Math.max(0,b-s);return item(c,`${s}/${b}`,`${pc(s,b)}% · ${left?left+' short':'matched'} · ${area(c)}`,left?'gold':'');})));
 }
 if(L==='good standing'){
  const isGood=c=>{const a=fn('clubAnalytics',c);return a?!!a.goodStanding:members(c)>=min;};
  const good=clubs.filter(isGood).sort((a,b)=>members(a)-members(b)||byName(a,b)),below=clubs.filter(c=>!isGood(c)).sort((a,b)=>members(a)-members(b));
  return show(card('Good standing',`${good.length}/${clubs.length}`,`${good.length} of ${clubs.length} clubs have at least ${min} members`,`A club is in good standing with at least ${min} current members. Clubs at ${min} or ${min+1} have no room to spare and are marked.`,'green','shield')+
   (below.length?section(`Below ${min} members`,'gold',below.map(c=>item(c,`+${Math.max(1,min-members(c))}`,`${members(c)} of ${min} members · ${area(c)}`,'gold'))):'')+
   section('In good standing','green',good.map(c=>{const n=members(c),tight=n<=min+1;return item(c,m(n),tight?`No room to spare · ${area(c)}`:area(c),tight?'gold':'');})));
 }
 if(L==='suspension risk'){
  const risk=clubs.filter(c=>susp(c).risk),rec=clubs.filter(c=>susp(c).recoveryNeeded).sort((a,b)=>members(a)-members(b));
  return show(card('Suspension risk',risk.length,`${risk.length} of ${clubs.length} clubs at true risk · ${rec.length} in recovery`,'A club is at risk with 2 or fewer current members, when a leader flags it, or with fewer than 8 members after 31 March 2027. Clubs with 3 to 7 members are in recovery: they need to reach 8 by then.',risk.length?'red':'green','warn')+
   section('At risk','red',risk.map(c=>item(c,m(members(c)),`${H(susp(c).reason||'Flagged by a leader')} · ${area(c)}`,'red')),'No club is at risk right now.')+
   (rec.length?section('Recovery · members to reach 8','gold',rec.map(c=>item(c,`+${8-members(c)}`,`${members(c)} of 8 members · ${area(c)}`,'gold'))):''));
 }
}
/* v694 (owner request 9 December 2026): from a club profile, the member tiles open who is behind the numbers:
   the 1 July base split into renewed and not renewed yet, members new since 1 July, and Sep 2027 renewals.
   The 1 July base is every member who joined before 1 July 2026 and was paid through September 2026. */
function person(m,value,note,flagTone){const t=flagTone?TONE[flagTone]:'';
 return `<div class="v692-row is-static${t?' is-flag':''}"${t?` style="--tone:${t}"`:''}><span class="v692-dot" aria-hidden="true"></span><span class="v692-name"><b>${H(m.name||'—')}</b><small>${note}</small></span><span class="v692-v">${H(value)}</span><span class="v692-chev"></span></div>`;}
function people(title,tone,list,empty){const t=TONE[tone]||TONE.blue;
 return `<div class="v692-sec" style="--tone:${t}"><span class="v692-sec-dot"></span><b>${H(title)}</b><small>${list.length?`${list.length} ${list.length===1?'member':'members'}`:''}</small></div>`+
  (list.length?`<div class="v692-list">${list.join('')}</div>`:`<p class="v692-empty">${H(empty||'Nobody.')}</p>`);}
function clubMembers(no,focus){
 const d=D();if(!d)return;const c=(d.clubs||[]).find(x=>norm(x.number)===norm(no));if(!c)return;
 const recs=(d.memberRecords||[]).filter(m=>norm(m.clubNumber)===norm(no)).sort((a,b)=>String(a.name).localeCompare(b.name));
 const join=m=>String(m.clubJoinDate||m.membershipBegin||'').slice(0,10),thru=m=>String(m.renewThrough||'').slice(0,10);
 const month=v=>fn('compactMonthYear',v)||v||'—',day=v=>fn('prettyDate',v)||v||'—';
 const base=recs.filter(m=>join(m)&&join(m)<'2026-07-01'&&thru(m)>='2026-09'),fresh=recs.filter(m=>join(m)>='2026-07-01');
 const renewed=base.filter(m=>thru(m)>='2027-03'),notYet=base.filter(m=>thru(m)<'2027-03');
 const want=num(c.baseMembers),cur=members(c),mar=secured(c),sep=num(fn('sep27SecuredCount',c));
 const check=want&&want!==base.length?`<p class="v692-empty">The member list shows ${base.length} members on the 1 July base; the club record says ${want}. The lists follow the member list.</p>`:'';
 if(!recs.length)return show(card(c.name,cur,'Members','No member list is imported for this club yet. Import the membership roster to see who renewed.','blue','people'));
 const paid=m=>`Paid through ${H(month(thru(m)))}${m.active===false?' · not active':''}`;
 if(focus==='sep'){
  const act=recs.filter(m=>m.active!==false),done=act.filter(m=>thru(m)>='2027-09'),open=act.filter(m=>thru(m)<'2027-09');
  return show(card(`${c.name} · Sep 27 secured`,`${sep}/${want||base.length}`,`${done.length} already paid through September 2027 · ${open.length} still to renew in April`,'Members who have already renewed for the April 2027 cycle. Everyone else needs to renew by 31 March 2027 to stay paid after that.','cyan','cycle')+
   people('Paid through Sep 2027','green',done.map(m=>person(m,month(thru(m)),`Joined ${H(day(join(m)))}`,'green')),'Nobody has renewed for April yet.')+
   people('Still to renew in April','gold',open.map(m=>person(m,month(thru(m)),paid(m),'')),'Everyone has renewed.'));
 }
 const head=focus==='mar'?card(`${c.name} · Mar 27 secured`,`${mar}/${want||base.length}`,`${renewed.length} of ${base.length} base members renewed · ${notYet.length} not yet · ${fresh.length} new since 1 July`,'The 1 July base is everyone paid on 1 July 2026. Base members who renewed in October, plus members who joined since, are paid through 31 March 2027.','green','cycle')
  :card(`${c.name} · Members`,cur,`${base.length} on the 1 July base · ${renewed.length} renewed · ${notYet.length} not yet · ${fresh.length} new`,'Who is behind the current member count: the 1 July base members and whether they renewed in October, then members who joined since 1 July.','cyan','people');
 return show(head+check+
  people('Not renewed yet','gold',notYet.map(m=>person(m,month(thru(m)),`On the 1 July base · ${paid(m)}`,'gold')),'Every base member has renewed.')+
  people('Renewed','green',renewed.map(m=>person(m,month(thru(m)),`On the 1 July base · joined ${H(day(join(m)))}`,'')),'No base member has renewed yet.')+
  people('New since 1 July','cyan',fresh.map(m=>person(m,month(thru(m)),`Joined ${H(day(join(m)))}`,'cyan')),'No new members since 1 July.'));
}
function annotateKpis(){
 document.querySelectorAll('#kpiGrid .kpi-card').forEach(card=>{
  const label=(card.querySelector('.kpi-label')||{}).textContent||'';
  if(!/^(clubs|active memberships|ti payments ytd|mar 27 secured|mar 2027 secured|good standing|suspension risk)$/i.test(label.trim()))return;
  card.dataset.v682Kpi=label.trim();card.setAttribute('role','button');card.tabIndex=0;card.setAttribute('aria-label',label.trim()+': show the clubs behind this figure');
  if(!card.querySelector('.v682-more'))card.insertAdjacentHTML('beforeend','<span class="v682-more" aria-hidden="true">Details ›</span>');
 });
}
function wrapKpis(){
 const base=G('renderKpis');if(!base)return false;if(base.__v682)return true;
 const w=function(){const r=base.apply(this,arguments);try{annotateKpis();}catch(_){}return r;};
 w.__v682=true;window.renderKpis=w;try{renderKpis=w;}catch(_){}
 annotateKpis();return true;
}
document.addEventListener('click',e=>{const k=e.target.closest&&e.target.closest('[data-v682-kpi]');if(k)explain(k.dataset.v682Kpi);});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target&&e.target.dataset&&e.target.dataset.v682Kpi){e.preventDefault();explain(e.target.dataset.v682Kpi);}});

/* ---------- start ---------- */
function start(tries=0){
 const a=wrapCalendar(),b=wrapKpis();
 if(document.getElementById('kpiGrid'))annotateKpis();
 if((!a||!b)&&tries<20)setTimeout(()=>start(tries+1),1000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>start(),{once:true});else start();
window.hdgV682={openEvent,explain,clubMembers};
})();
