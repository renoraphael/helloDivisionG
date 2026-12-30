/* v767: Tools → Meetings and the meeting details sheet.
   Screens only. The roster parser, agenda builder, meeting timer and ballot are the app's own and are not changed;
   this file opens them and reads the meeting records they already keep. No new saved fields. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const cm=window.hdgCm;
const host=$('communityPanelOverview767');
if(!cm||!host)return;
const H=v=>esc(v==null?'':v);
const norm=v=>normalized(v);
const me=()=>activeDashboardUser();
const isMember=()=>me().role==='member';
const narrow=()=>matchMedia('(max-width:820px)').matches;
const MEET=new Set(['overview767','agenda','ttm','slides','meetingTools']);

/* ---------- icons and buttons ---------- */
const ICON={
 wa:'<path d="M4 20l1.4-4.2A8 8 0 1 1 8.4 18.7z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.4-2-1-.9.9a4.6 4.6 0 0 1-2.100-2.100l.9-.9-1-2z"/>',
 addcal:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16M12 13v4M10 15h4"/>',
 pencil:'<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
 more:'<path d="M5 12h.01M12 12h.01M19 12h.01"/>',
 eye:'<path d="M2 12s3.5-6 10-6 10 6 10 6-3.500 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/>',
 download:'<path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"/>',
 board:'<rect x="4" y="4" width="7" height="7" rx="1.500"/><rect x="13" y="4" width="7" height="7" rx="1.500"/><rect x="4" y="13" width="7" height="7" rx="1.500"/><rect x="13" y="13" width="7" height="7" rx="1.500"/>',
 import:'<path d="M14 3H6v18h12V7zM14 3v4h4M12 11v6m0 0-2.500-2.500M12 17l2.500-2.500"/>',
 export:'<path d="M14 3H6v18h12V7zM14 3v4h4M12 17v-6m0 0-2.500 2.500M12 11l2.500 2.500"/>',
 play:'<path d="M7 5l12 7-12 7z"/>',
 ballot:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="m8 12 3 3 5-6"/>',
 watch:'<circle cx="12" cy="14" r="7"/><path d="M12 14V10M10 3h4M12 3v4"/>',
 doc:'<path d="M14 3H6v18h12V7zM14 3v4h4M9 12h6M9 16h6"/>',
 photo:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.500" cy="10" r="1.500"/><path d="m4 18 5-5 4 4 3-3 4 4"/>',
 slides:'<rect x="3" y="4" width="18" height="12" rx="1.500"/><path d="M12 16v4M8 21h8"/>',
 copy:'<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 9V5H4v11h5"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 fill:'<circle cx="10" cy="8" r="3.500"/><path d="M3.500 20c0-3.500 3-5.500 6.500-5.500M18 13v6M15 16h6"/>',
 check:'<path d="m5 12 5 5 9-10"/>',
 x:'<path d="m6 6 12 12M18 6 6 18"/>',
 trash:'<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
 club:'<circle cx="9" cy="8" r="3.200"/><path d="M3 19c0-3.300 2.700-5 6-5s6 1.700 6 5M16 5.500a3 3 0 0 1 0 5.800M18 14.500c2 .7 3 2.200 3 4.500"/>',
 pin:'<path d="M12 21s-7-6-7-11.500a7 7 0 0 1 14 0C19 15 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>',
 globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
 video:'<rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 10 6-3v10l-6-3"/>',
 school:'<path d="M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5"/>',
 users:'<circle cx="9" cy="8" r="3.200"/><path d="M3 19c0-3.300 2.700-5 6-5s6 1.700 6 5M16 5.500a3 3 0 0 1 0 5.800"/>',
 user:'<circle cx="12" cy="8" r="3.500"/><path d="M5 20c0-3.500 3-5.500 7-5.500s7 2 7 5.500"/>',
 flag:'<path d="M5 21V4h11l-1.500 4L16 12H5"/>',
 list:'<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
 link:'<path d="M10 14a4 4 0 0 0 6 .5l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6-.5l-3 3a4 4 0 0 0 6 6l1-1"/>',
 note:'<path d="M5 4h14v12l-5 4H5zM14 20v-4h5M9 9h6M9 13h3"/>',
 repeat:'<path d="M17 3l3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 0 1-3 3H4"/>'
};
const svg=k=>`<svg class="mt-ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
const ico=(k,label,act,v='',cls='ds-quiet')=>`<button type="button" class="ds-btn ds-m ${cls} ds-ico" aria-label="${H(label)}" data-mt="${act}"${v?` data-v="${H(v)}"`:''}>${svg(k)}</button>`;
const btn=(k,label,act,cls,v='')=>`<button type="button" class="ds-btn ds-m ${cls}" data-mt="${act}"${v?` data-v="${H(v)}"`:''}>${svg(k)}<span>${H(label)}</span></button>`;

/* ---------- small helpers ---------- */
const dateOf=iso=>new Date(`${iso}T12:00:00`);
const fmt=(iso,o)=>dateOf(iso).toLocaleDateString('en-GB',o).replace(/,/g,'');
const short=iso=>fmt(iso,{weekday:'short',day:'numeric',month:'short'});
const long=iso=>fmt(iso,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const today=()=>communityDisplayNow().iso;
const clubByNumber=no=>no?(db.clubs||[]).find(c=>norm(c.number)===norm(no))||null:null;
const profile=c=>c?publicClubProfile(c):{};
const shortName=c=>c?cm.shortName(c):'';
const toneOf=code=>{const i=(db.areas||[]).map(a=>a.code).indexOf(code);return i<0?'var(--ds-neutral-mark)':`var(--ds-area-${i%4+1})`;};
const areaBadge=code=>code?`<span class="mt-area" style="--c:${toneOf(code)}">${H(code)}</span>`:'';
const initials=name=>String(name||'?').trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase();
const who=v=>agendaIsPlaceholder(v)?'':String(v).trim();
const clubNo=v=>String(v||'').replace(/^0+/,'');
const hybrid=mode=>/hybrid|option/i.test(String(mode||''));
const onlineOnly=(mode,place='')=>(!!mode&&cm.isOnline(mode))||(!hybrid(mode)&&/^online/i.test(String(place||'').trim()));

/* ---------- meeting records ---------- */
let sel='',pending=null,allPast=false,menu=false;
const records=()=>agendaStore().filter(r=>r.meetingDate&&meetingClubAllowedV725(r.clubNumber));
const upcoming=all=>all.filter(r=>r.meetingDate>=today()).sort((a,b)=>a.meetingDate.localeCompare(b.meetingDate)||String(a.clubName).localeCompare(String(b.clubName)));
const past=all=>all.filter(r=>r.meetingDate<today()).sort((a,b)=>b.meetingDate.localeCompare(a.meetingDate)||String(a.clubName).localeCompare(String(b.clubName)));
function current(){
 if(pending)return null;
 const all=records();
 const r=all.find(x=>x.id===sel)||all.find(x=>x.id===communityAgendaCurrentRecord()?.id)||upcoming(all)[0]||past(all)[0]||null;
 sel=r?.id||'';return r;
}
/* the tools work on the app's current meeting, so choose it there first */
function ensure(){
 const r=current();if(!r)return null;
 if(communityAgendaCurrentRecord()?.id!==r.id&&selectCommunityAgendaMeeting(r.id)===false)return null;
 return r;
}
/* a new record from the club's schedule, in the same shape as the app's own "New from club" */
function create(number,date){
 const club=clubByNumber(number);if(!club||!date)return null;
 const have=agendaStore().find(r=>norm(r.clubNumber)===norm(number)&&r.meetingDate===date);if(have)return have;
 const record={id:`agenda-${norm(club.number)}-${date}`,...agendaClubDefaults(club,date),theme:'',wordOfDay:{word:'',pronunciation:'',definition:''},speakers:[],education:null,source:{type:'club-defaults',importedAt:new Date().toISOString()}};
 record.warnings=agendaValidateMeeting(record);
 agendaStore().push(record);
 agendaRefreshRecordClubData(record,club);
 saveData();
 return record;
}

/* ---------- moving between the overview and the app's tools ---------- */
function goMeetings(){
 history.replaceState(null,'','#club-meetings');
 window._activateDashboardFromHash();
 showCommunityPanel('overview767');
 window.scrollTo({top:0,behavior:'instant'});
}
window.hdgOpenMeeting=function(number,date){
 const r=agendaStore().find(x=>norm(x.clubNumber)===norm(number)&&x.meetingDate===date);
 if(isMember()){showCommunityPanel('meetings');if(r)selectCommunityAgendaMeeting(r.id);return;}
 if(r){if(selectCommunityAgendaMeeting(r.id)===false)return;pending=null;sel=r.id;}
 else pending={club:String(number),date};
 goMeetings();
};
function openTool(panel){
 if(!ensure())return false;
 showCommunityPanel(panel);
 window.scrollTo({top:0,behavior:'instant'});
 return true;
}
function editAt(id){
 if(!openTool('agenda'))return;
 const d=$('agendaRecordEditorDisclosure');if(d)d.open=true;
 /* the roles the leader sees are the app's "Meeting roles" card, which is drawn just after the panel opens */
 let tries=0;
 const go=()=>{
  const el=id&&(document.querySelector(`#v483Glance [data-target="${id}"]`)||$(id));
  for(let p=el?.closest('details');p;p=p.parentElement?.closest('details'))p.open=true;
  if(el&&!el.getClientRects().length&&++tries<10){setTimeout(go,150);return;}
  (el||d)?.scrollIntoView({block:'center'});el?.focus({preventScroll:true});
 };
 setTimeout(go,120);
}
function meetingTool(action){
 if(!openTool('meetingTools'))return;
 $('v725MeetingBar')?.querySelector(`[data-v725-action="${action}"]`)?.click();
}

/* ---------- the overview ---------- */
const CORE=[['tom','Toastmaster','agendaEditTom'],['ttm','Table Topics Master','agendaEditTtm'],['ge','General Evaluator','agendaEditGe'],
 ['grammarian','Grammarian','agendaEditGrammarian'],['ahCounter','Ah-Counter','agendaEditAhCounter'],['timer','Timer','agendaEditTimer']];
function meetingMode(r){const c=clubByNumber(r.clubNumber);return profile(c).meetingMode||c?.mode||'';}
function whereOf(r){
 const mode=meetingMode(r);
 if(onlineOnly(mode,r.venue))return 'Online';
 return [r.venue&&r.venue!=='TBA'?r.venue:'',hybrid(mode)?'online':''].filter(Boolean).join(' + ');
}
function zoneOfRecord(r){const c=clubByNumber(r.clubNumber);return r.timezone||(c?clubTimezoneInfo(c,profile(c)).alias:'');}
function rosterText(r){
 const where=whereOf(r),word=r.wordOfDay?.word;
 const line=(label,v)=>`${label}: ${who(v)||'— open —'}`;
 return [`${r.clubName||'Club meeting'}${r.meetingNumber?` — meeting ${r.meetingNumber}`:''}`,
  `${long(r.meetingDate)}, ${r.startTime||'time TBA'} ${zoneOfRecord(r)}`.trim(),
  where?`Venue: ${where}`:'',r.theme?`Theme: ${r.theme}`:'',word?`Word of the Day: ${word}`:'','',
  ...CORE.map(([k,label])=>line(label,r.roles?.[k])),
  ...(r.speakers||[]).flatMap((s,i)=>[`${line(`Speaker ${i+1}`,s.name)}${who(s.title)?` — "${s.title.trim()}"`:''}`,line(`Evaluator ${i+1}`,s.evaluator)])
 ].filter((x,i,all)=>x!==''||all[i-1]!=='').join('\n');
}
function recordRow(r,isPast){
 const c=clubByNumber(r.clubNumber),list=cm.slots(r),f=list&&cm.fill(list);
 const sub=[short(r.meetingDate),r.meetingNumber?`meeting ${r.meetingNumber}`:!list&&!isPast?'not started':''].filter(Boolean).join(' · ');
 const mark=isPast?(list?`<em class="mt-done" title="Held">${svg('check')}</em>`:'<em>–</em>'):`<em>${f?`${f.done}/${f.all}`:'–'}</em>`;
 return `<button type="button" class="mt-rec" data-mt="pick" data-v="${H(r.id)}" aria-current="${r.id===sel}" style="--c:${toneOf(c?.area||r.area)}"><i></i><span><b>${H(shortName(c)||r.clubName||'Club')}</b><small>${H(sub)}</small></span>${mark}</button>`;
}
function listCard(){
 const all=records(),up=upcoming(all),old=past(all),shown=allPast?old:old.slice(0,6);
 const top=`<div class="mt-new">${btn('wa','Paste WhatsApp roster','paste','ds-pri')}${btn('addcal','New from club schedule','new','ds-quiet')}</div>`;
 if(narrow()){
  const opt=r=>`<option value="${H(r.id)}"${r.id===sel?' selected':''}>${H(`${short(r.meetingDate)} · ${shortName(clubByNumber(r.clubNumber))||r.clubName}`)}</option>`;
  return `<section class="mt-card mt-list">${top}${all.length?`<label class="mt-pick"><span>Meeting</span><select id="mtPickSelect">${pending?'<option value="" selected>Choose a saved meeting</option>':''}${up.length?`<optgroup label="Coming up">${up.map(opt).join('')}</optgroup>`:''}${old.length?`<optgroup label="Past">${old.map(opt).join('')}</optgroup>`:''}</select></label>`:''}</section>`;
 }
 return `<section class="mt-card mt-list">${top}
  ${up.length?`<p class="mt-label">Coming up</p>${up.map(r=>recordRow(r,false)).join('')}`:''}
  ${old.length?`<p class="mt-label">Past</p>${shown.map(r=>recordRow(r,true)).join('')}`:''}
  ${old.length>6?`<button type="button" class="mt-more" data-mt="all-past">${allPast?'Show fewer':`Show all ${old.length} past meetings`}</button>`:''}</section>`;
}
function headCard(r){
 const c=clubByNumber(r.clubNumber),list=cm.slots(r),made=generatedMeetingsV725.has(r.id),word=r.wordOfDay?.word;
 const meta=[short(r.meetingDate),r.startTime?`${r.startTime} ${zoneOfRecord(r)}`.trim():'Time TBA',whereOf(r)].filter(Boolean).map(H).join(' · ')+(word?` · Word of the Day: <b>${H(word)}</b>`:'');
 const step=(n,label,state)=>`<span class="mt-step ${state}"${state==='now'?' aria-current="step"':''}>${state==='done'?svg('check'):''}${n} ${label}</span>`;
 const tool=(k,tone,title,sub,a,b)=>`<div class="mt-tool" style="--t:${tone}"><span class="mt-tic">${svg(k)}</span><b>${title}</b><small>${H(sub)}</small><div>${a}${b}</div></div>`;
 let slides=0;try{slides=agendaPresentationSlides(r,agendaPresentationTemplate(r)).length;}catch(_){}
 const template=AGENDA_TEMPLATES[r.template]?.label||'Regular';
 const planned=r.tableTopicsPlannedSpeakers||6;
 return `<section class="mt-card mt-head">
  <div class="mt-headtop"><div><p class="mt-eyebrow">${H([shortName(c)||r.clubName,r.meetingNumber?`Meeting ${r.meetingNumber}`:''].filter(Boolean).join(' · '))}</p>
    <h2>${H(r.theme||'No theme yet')}</h2><p class="mt-meta">${meta}</p></div>
   <div class="mt-acts">${ico('pencil','Edit meeting details','edit')}
    <span class="mt-menuwrap">${ico('more','More','more','','ds-quiet')}${menu?`<span class="mt-menu" role="menu">
      <button type="button" role="menuitem" data-mt="poster">${svg('photo')}<span>Make a club poster</span></button>
      <button type="button" role="menuitem" data-mt="copy">${svg('copy')}<span>Copy roster to WhatsApp</span></button>
      ${c?`<button type="button" role="menuitem" data-mt="club" data-v="${H(c.number)}">${svg('club')}<span>Club profile</span></button>`:''}</span>`:''}</span></div></div>
  <div class="mt-steps">${step(1,'Roster read',list?'done':'now')}${step(2,'Review roles',made?'done':list?'now':'')}${step(3,'Generate',made?'done':'')}</div>
  <div class="mt-tools">
   ${tool('doc','var(--ds-accent)','Agenda',`A4 · ${template} · ${made?'ready':'not generated yet'}`,ico('eye','Open agenda','agenda'),ico('download','Download agenda PDF','pdf'))}
   ${tool('photo','var(--ds-area-3)','Table Topics',`${planned} speakers planned`,ico('board','Edit picture board','ttm'),ico('import','Import PDF or PPTX','ttm-import'))}
   ${tool('slides','var(--ds-area-2)','Slides',slides?`${slides} slides`:'From the agenda',ico('play','Present','present'),ico('export','Export PPTX','pptx'))}
   ${tool('watch','var(--ds-good)','Timer & Ballot','Timing from the agenda',ico('play','Start timer','timer'),ico('ballot','Open ballot','vote'))}
  </div></section>`;
}
function rolesCard(r){
 const list=cm.slots(r),f=list&&cm.fill(list),flow=agendaMeetingFlow(r);
 const rows=CORE.map(([k,label,id])=>{const name=who(r.roles?.[k]);return `<li><span>${label}</span><b class="${name?'':'mt-open'}">${H(name||'open')}</b>${ico(name?'pencil':'fill',name?`Change ${label}`:`Fill ${label}`,'role',id)}</li>`;}).join('');
 const orders=[[AGENDA_FLOW_A,'Speeches first'],[AGENDA_FLOW_B,'Topics first'],[AGENDA_FLOW_C,'Break first']];
 return `<section class="mt-card mt-roles"><h3>Roles <small>${f?`· ${f.done} of ${f.all}`:'· not posted yet'}</small></h3><ul>${rows}</ul>
  <p class="mt-small">Meeting order</p><div class="ds-seg mt-order" role="group" aria-label="Meeting order">${orders.map(([v,l])=>`<button type="button" data-mt="order" data-v="${v}" aria-pressed="${v===flow}">${l}</button>`).join('')}</div></section>`;
}
function speakersCard(r){
 const rows=(r.speakers||[]).map((s,i)=>{
  if(!who(s.name))return `<li><p class="mt-small">Speaker ${i+1} · <span class="mt-open">open slot</span></p></li>`;
  const bits=[s.pathway,s.projectNum?`Level ${s.projectNum}`:'',s.projectName,s.time,who(s.evaluator)?`evaluator ${s.evaluator}`:'evaluator open'].filter(x=>who(x));
  return `<li><p><b>${H(s.name)}</b>${who(s.title)?` · <i>“${H(s.title)}”</i>`:''}</p><p class="mt-small">${H(bits.join(' · '))}</p></li>`;
 }).join('');
 return `<section class="mt-card mt-speakers"><h3><span>Prepared speakers</span>${ico('plus','Add a speaker','speaker')}</h3><ul>${rows||'<li><p class="mt-small">No prepared speakers yet.</p></li>'}</ul>
  <button type="button" class="ds-btn ds-m ds-quiet mt-copy" data-mt="copy">${svg('copy')}<span>Copy roster back to WhatsApp</span></button></section>`;
}
function pendingCard(){
 const c=clubByNumber(pending.club),p=profile(c),mode=p.meetingMode||c?.mode;
 const place=onlineOnly(mode,p.publicLocation)?'Online':p.locationTitle||p.publicLocation||'';
 return `<section class="mt-card mt-head"><div class="mt-headtop"><div><p class="mt-eyebrow">${H(`${shortName(c)} · ${short(pending.date)}`)}</p><h2>No roster yet</h2>
   <p class="mt-meta">${H([long(pending.date),meetingHours(p.meetingSchedule||'').start,place].filter(Boolean).join(' · '))}</p></div></div>
  <div class="mt-new mt-row">${btn('wa','Paste WhatsApp roster','paste','ds-pri')}${btn('addcal','Start from club schedule','start','ds-quiet')}</div></section>`;
}
function draw(){
 if(isMember())return;
 const r=current();
 let main;
 if(pending)main=pendingCard();
 else if(r)main=`${headCard(r)}<div class="mt-two">${rolesCard(r)}${speakersCard(r)}</div>`;
 else main='<section class="mt-card mt-empty"><h2>No meetings yet</h2><p class="mt-meta">Paste a WhatsApp roster, or start one from a club’s schedule.</p></section>';
 host.innerHTML=`<div class="mt-wrap">${listCard()}<div class="mt-main">${main}</div></div>`;
}

/* ---------- the two input sheets ---------- */
function formOf(id,html){const f=document.createElement('form');f.id=id;f.innerHTML=html;return f;}
function pasteSheet(){
 const club=pending?.club||current()?.clubNumber||'';
 const f=formOf('mtPasteForm',`<section><h3 data-ic="role">WhatsApp roster</h3><label for="mtPaste">Paste the whole message</label>
  <textarea id="mtPaste" rows="12" required spellcheck="false" placeholder="Paste the WhatsApp meeting roster here."></textarea><p id="mtPasteMsg" role="status"></p></section>`);
 f.onsubmit=e=>{
  e.preventDefault();
  const area=$('agendaRosterPaste'),status=$('agendaImportStatus'),pick=$('agendaImportClub');
  const option=pick&&[...pick.options].find(o=>o.value&&norm(o.value)===norm(club));
  if(option)pick.value=option.value;
  area.value=f.querySelector('#mtPaste').value;
  status.className='agenda-import-status';status.textContent='';
  window.hdgV724Import();
  if(!status.classList.contains('v724-result')){f.querySelector('#mtPasteMsg').textContent=status.textContent||'The roster could not be read.';return;}
  window.hdSheet.close(true);
  pending=null;sel=communityAgendaCurrentRecord()?.id||sel;
  goMeetings();cm.toast('Roster read');
 };
 window.hdSheet.open({form:f,eyebrow:'Meetings · Roster',title:'Paste a WhatsApp roster',sub:'Roles, speakers, theme and date are read automatically',saveLabel:'Read roster',focus:'#mtPaste'});
}
function newSheet(){
 const clubs=communityScopedClubsForRole().filter(c=>!profile(c).inactive).sort((a,b)=>shortName(a).localeCompare(shortName(b)));
 if(!clubs.length)return;
 const first=clubByNumber(pending?.club||current()?.clubNumber)||clubs[0];
 const f=formOf('mtNewForm',`<section><h3 data-ic="role">Meeting</h3><label for="mtNewClub">Club</label>
  <select id="mtNewClub">${clubs.map(c=>`<option value="${H(c.number)}"${norm(c.number)===norm(first.number)?' selected':''}>${H(`${c.area} · ${shortName(c)}`)}</option>`).join('')}</select>
  <label for="mtNewDate">Date</label><input id="mtNewDate" type="date" required></section>`);
 const club=f.querySelector('#mtNewClub'),date=f.querySelector('#mtNewDate');
 const next=()=>{const c=clubByNumber(club.value);date.value=c?agendaNextMeetingDateForClub(c):'';};
 next();club.addEventListener('change',next);
 f.onsubmit=e=>{
  e.preventDefault();
  const record=create(club.value,date.value);if(!record)return;
  window.hdSheet.close(true);
  if(selectCommunityAgendaMeeting(record.id)===false)return;
  pending=null;sel=record.id;goMeetings();
 };
 window.hdSheet.open({form:f,eyebrow:'Meetings · Meeting',title:'New meeting',sub:'Time and venue come from the club schedule',saveLabel:'Create meeting',focus:'#mtNewClub'});
}

/* ---------- clicks on the overview ---------- */
host.addEventListener('click',e=>{
 const b=e.target.closest('[data-mt]');if(!b)return;
 const act=b.dataset.mt,v=b.dataset.v||'';
 if(act!=='more')menu=false;
 if(act==='paste')pasteSheet();
 else if(act==='new')newSheet();
 else if(act==='start'){const r=create(pending.club,pending.date);if(r&&selectCommunityAgendaMeeting(r.id)!==false){pending=null;sel=r.id;draw();}}
 else if(act==='pick'){if(selectCommunityAgendaMeeting(v)!==false){pending=null;sel=v;draw();}}
 else if(act==='all-past'){allPast=!allPast;draw();}
 else if(act==='more'){menu=!menu;draw();if(menu)host.querySelector('.mt-menu button')?.focus();}
 else if(act==='edit')editAt('');
 else if(act==='role')editAt(v);
 else if(act==='agenda')openTool('agenda');
 else if(act==='pdf'){
  const r=current();if(!openTool('agenda'))return;
  if(generatedMeetingsV725.has(r.id))downloadCommunityAgendaPDFV413();
  else{cm.toast('Generate the agenda, then download the PDF');setTimeout(()=>$('agendaGenerateButton')?.scrollIntoView({block:'center'}),60);}
 }
 else if(act==='ttm')openTool('ttm');
 else if(act==='ttm-import'){if(openTool('ttm'))$('ttmImportFile')?.click();}
 else if(act==='present'){if(ensure())openClubPresentationMode();}
 else if(act==='pptx'){if(ensure())exportClubMeetingPresentationPptx();}
 else if(act==='timer')meetingTool('timer');
 else if(act==='vote')meetingTool('vote');
 else if(act==='order'){if(ensure()){agendaChooseMeetingFlowV448(v);draw();}}
 else if(act==='speaker'){
  if(!openTool('agenda'))return;
  const d=$('agendaRecordEditorDisclosure');if(d)d.open=true;addAgendaSpeakerRow();
  setTimeout(()=>{const rows=document.querySelectorAll('#agendaSpeakerEditor .agenda-speaker-edit-row'),last=rows[rows.length-1];last?.scrollIntoView({block:'center'});last?.querySelector('input,select')?.focus({preventScroll:true});},60);
 }
 else if(act==='copy'){const r=current();if(r){cm.copyText(rosterText(r),'Roster copied');draw();}}
 else if(act==='poster'){if(ensure())window.openCurrentMeetingPosterV725();}
 else if(act==='club'){draw();openClubDirectory(v);}
});
host.addEventListener('change',e=>{
 if(e.target.id==='mtPickSelect'&&e.target.value&&selectCommunityAgendaMeeting(e.target.value)!==false){pending=null;sel=e.target.value;draw();$('mtPickSelect')?.focus();}
});
host.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu){menu=false;draw();host.querySelector('[data-mt="more"]')?.focus();}});
document.addEventListener('click',e=>{if(menu&&!e.target.closest('.mt-menuwrap')){menu=false;if(activeCommunityPanel==='overview767')draw();}});
$('v725MeetingBar')?.addEventListener('click',e=>{if(e.target.closest('[data-v767="overview"]'))goMeetings();});

/* ---------- panel switching: Meetings lives under Tools ---------- */
const show=window.showCommunityPanel;
let routing=false;
window.showCommunityPanel=function(panel){
 if(isMember())return show.apply(this,arguments);
 if(panel==='meetings')panel='overview767';
 const community=$('community'),here=()=>!community.hidden||/^#(community|club-meetings)$/.test(location.hash);
 const from=activeCommunityPanel;
 const result=show.call(this,panel);
 if(here()&&!routing){
  const meet=MEET.has(panel),want=meet?'#club-meetings':'#community';
  if(panel!=='poster'&&(meet||location.hash==='#club-meetings')&&location.hash!==want){
   routing=true;history.replaceState(null,'',want);window._activateDashboardFromHash();routing=false;
  }
 }
 if(panel==='overview767'){
  if(MEET.has(from)&&from!=='overview767'){sel=communityAgendaCurrentRecord()?.id||sel;pending=null;}
  menu=false;draw();
 }
 return result;
};
/* called by the router whenever a tab opens */
window.hdg767Route=function(tool){
 const member=isMember(),on=tool&&!member;
 document.body.classList.toggle('mt767',on);
 if(member||routing||$('community').hidden)return;
 routing=true;
 if(on&&!MEET.has(activeCommunityPanel))window.showCommunityPanel('overview767');
 else if(!on&&MEET.has(activeCommunityPanel))window.showCommunityPanel('events');
 routing=false;
};
/* the sidebar item always returns to the overview */
document.querySelector('.nav [data-tab="club-meetings"]')?.addEventListener('click',()=>{if(!isMember())window.showCommunityPanel('overview767');});
matchMedia('(max-width:820px)').addEventListener('change',()=>{if(activeCommunityPanel==='overview767')draw();});

/* ================= the meeting details sheet ================= */
const dlg=document.createElement('dialog');
dlg.id='mtSheet';dlg.setAttribute('aria-labelledby','mtSheetTitle');
document.body.appendChild(dlg);
let open_=null; /* {event, confirm, actions, opener} */

const keepTip=into=>{const tip=$('dsTip');if(tip){tip.classList.remove('show');into.appendChild(tip);}};
function closeSheet(){
 if(!dlg.open)return;
 keepTip(document.body);dlg.close();
 const back=open_?.opener;open_=null;
 if(back?.isConnected)back.focus({preventScroll:true});
}
const dayNumber=iso=>Math.round(dateOf(iso).getTime()/864e5);
const clock=t=>cm.clock24(t);
function webLink(...values){
 for(const v of values){
  if(!v)continue;
  const list=typeof v==='object'?Object.values(v):[v];
  for(const x of list){
   if(typeof x!=='string')continue;
   const m=x.match(/https?:\/\/[^\s"'<>)]+/i);
   if(m&&!/toastmasters\.org|instagram|facebook|maps\.|goo\.gl\/maps/i.test(m[0]))return m[0];
  }
 }
 return '';
}
function phoneOfOfficer(club,name,role){
 const o=(db.officerRecords||[]).find(x=>norm(x.clubNumber)===norm(club.number)&&x.role===role&&x.name===name&&!officerIsPast(x));
 let raw=o&&!/@/.test(String(o.contact||''))?String(o.contact||''):'';
 if(raw.replace(/\D/g,'').length<8){
  const m=(db.memberRecords||[]).find(x=>x.phone&&((o?.memberId&&x.memberId===o.memberId)||(norm(x.clubNumber)===norm(club.number)&&norm(x.name)===norm(name))));
  raw=String(m?.phone||'');
 }
 const digits=raw.replace(/\D/g,'').replace(/^0/,'62');
 return digits.length>8?digits:'';
}
const recordOfEvent=(e,iso)=>{
 const list=e.kind==='TLI'?db.tlis:e.kind==='Contest'?db.contests:null;if(!list)return null;
 const title=r=>r.name||r.title;
 return list.find(r=>title(r)===e.title&&r.date&&Math.abs(dayNumber(r.date)-dayNumber(iso))<=1)||list.find(r=>title(r)===e.title)||null;
};
/* the same series' next dates, from the calendar's own list (so breaks are respected) */
function nextDates(e){
 const out=[],base=dateOf(e.iso);
 for(let k=0;k<3&&out.length<3;k++){
  const d=new Date(base.getFullYear(),base.getMonth()+k,1);
  out.push(...cm.monthItems(d.getFullYear(),d.getMonth(),'Club meeting')
   .filter(x=>!x.special&&!x.communityEvent&&norm(x.clubNumber)===norm(e.clubNumber)&&!!x.extraSeries===!!e.extraSeries&&x.title===e.title&&x.iso>e.iso)
   .map(x=>x.iso).sort());
 }
 return out.slice(0,3);
}
function statusPill(e,iso,zone){
 const d=dayNumber(iso)-dayNumber(communityDisplayNow(zone).iso);
 let live=false;
 if(d===0&&e.kind==='Club meeting'&&!e.listing){try{const x=dateOf(iso);live=communityMeetingLiveInfo({...e,day:x.getDate()},x.getFullYear(),x.getMonth(),zone).live;}catch(_){}}
 if(live)return '<span class="mt-pill good"><i></i>Live now</span>';
 const text=d===0?'Today':d===1?'Tomorrow':d>1?`In ${d} days`:d===-1?'Yesterday':`${-d} days ago`;
 return `<span class="mt-pill${d>=0?' blue':''}">${text}</span>`;
}
/* A club meeting is shown in the club's own zone first, whatever the calendar's WIB/WITA switch says. */
function inClubZone(e,c,p){
 const from=e.timezone||communityDisplayTimezone();
 if(e.listing||e.kind!=='Club meeting'||!c)return {e,zone:from,on:e.iso};
 const zone=clubTimezoneInfo(c,p).alias;
 if(zone===from||!e.time||e.time==='TBA')return {e:{...e,timezone:zone},zone,on:e.iso};
 const start=convertClock(e.time,from,zone),d=dateOf(e.iso);
 d.setDate(d.getDate()+start.dayShift);
 const endTime=e.endTime?convertClock(e.endTime,from,zone).time:e.endTime;
 return {e:{...e,time:start.time,endTime,timezone:zone},zone,on:start.dayShift?d.toLocaleDateString('en-CA'):e.iso};
}
/* everything the sheet shows, gathered from the calendar item */
function facts(item){
 const listing=item.listing||null,iso=item.iso;
 const c=listing?listing.own:clubByNumber(item.clubNumber),p=profile(c);
 const {e,zone,on}=inClubZone(item,c,p);
 const sp=e.specialId?(db.database?.specialMeetings||[]).find(s=>s.id===e.specialId)||null:null;
 const rec=recordOfEvent(e,iso);
 const special=!!e.special,community=!!e.communityEvent,isClub=e.kind==='Club meeting';
 const type=e.kind==='TLI'?'TLI training':e.kind==='Contest'?'Contest':community?'Community event':special?'Special meeting':e.extraSeries?'Meeting series':'Club meeting';
 const dot=e.kind==='TLI'?'var(--ds-accent)':e.kind==='Contest'?'var(--ds-bad)':special?'var(--ds-soon)':'';
 const name=listing?listing.name:special?(e.specialTitle||e.title):isClub&&!e.extraSeries?(c?.name||e.title):e.title;
 const mode=listing?(listing.online?'Online':listing.d?.meetingMode||''):rec?rec.mode||'':sp?sp.mode||p.meetingMode||c?.mode||'':e.mode||p.meetingMode||c?.mode||'';
 let venue='',address='';
 if(listing)venue=listing.d?.publicLocation||'';
 else if(rec){venue=rec.venue&&rec.venue!=='TBA'?rec.venue:'';address=[rec.city,rec.island].filter(Boolean).join(', ');}
 else if(special)venue=e.venue||sp?.venue||'';
 else if(e.extraSeries&&e.seriesLocation)venue=e.seriesLocation;
 else if(c){const v=clubVenueParts(c,p);venue=v.title;address=v.detail;}
 const online=onlineOnly(mode,venue);
 const link=webLink(sp?.notes,e.notes,e.seriesNotes,rec?.venue,rec?.link,p.meetingLink,p.onlineLinkText,venue,address,listing?.d?.meetingLink);
 let end=e.endTime||'';
 if(!end&&rec?.end)end=displayEventTime(rec.end,eventTimezoneInfo(rec).alias).time;
 const schedule=listing?listing.schedule:e.extraSeries?(p.extraSchedules||[]).find(x=>(x.title||'')===e.title)?.schedule:p.meetingSchedule;
 const repeat=isClub&&!special&&schedule?meetingRecurrenceLabel(schedule):'';
 const city=c?.city||(listing&&listing.hub?listing.hub.replace(/ Metro$/,''):'');
 return {e,c,p,sp,rec,listing,special,community,isClub,type,dot,name,mode,venue,address,online,link,end,repeat,city,zone,iso,on};
}
function whenBlock(f){
 const {e,zone,on:iso}=f,other=zone==='WITA'?'WIB':'WITA',has=e.time&&e.time!=='TBA';
 let second='';
 if(has&&(zone==='WIB'||zone==='WITA')){const t=convertClock(e.time,zone,other);second=`${t.time} ${other}${t.dayShift?t.dayShift>0?' (next day)':' (previous day)':''} · `;}
 const next=f.isClub&&!f.special&&!f.listing?nextDates(e):[];
 return `<section class="mt-sec"><div class="mt-when"><div class="mt-date"><span>${H(fmt(iso,{weekday:'short'}))}</span><b>${Number(iso.slice(8))}</b></div>
   <div><p class="mt-big">${H(has?e.time:'Time to be announced')}${has?`<small>${H(zone)}${f.end?` · to ${H(f.end)}`:''}</small>`:''}</p><p class="mt-small">${H(second+long(iso))}</p></div>
   ${ico('addcal','Add to my calendar (.ics)','ics')}</div>
  ${f.isClub?`<div class="mt-next"><span>${svg('repeat')}${H(f.special?'One-off':f.repeat||'Regular meeting')}</span>${next.map(d=>`<span>${H(fmt(d,{day:'numeric',month:'short'}))}</span>`).join('')}</div>`:''}</section>`;
}
function whereBlock(f){
 const fmtName=f.online?'Online':hybrid(f.mode)?'Hybrid':f.mode?'In person':'';
 const chip=fmtName?`<dt>Format</dt><dd><span class="mt-chip">${svg(f.online?'globe':hybrid(f.mode)?'users':'pin')}${fmtName}</span></dd>`:'';
 const link=f.link?`<a class="mt-link" href="${H(f.link)}" target="_blank" rel="noopener noreferrer">${svg('link')}${H(f.link.replace(/^https?:\/\//,''))}</a>`:'';
 const none='<small>No meeting link listed — ask the club officers.</small>';
 const rows=f.online?`${chip}<dt>Join</dt><dd>${link||none}</dd>`
  :`${chip}<dt>Venue</dt><dd>${f.venue?`${H(f.venue)}${f.address&&f.address!==f.venue?`<small>${H(f.address)}</small>`:''}`:'<small>Not listed</small>'}</dd>${hybrid(f.mode)?`<dt>Online</dt><dd>${link||none}</dd>`:''}`;
 return `<section class="mt-sec"><h3>${svg(f.online?'globe':'pin')}${f.online?'Online':'Where'}</h3><dl class="mt-kv">${rows}</dl></section>`;
}
function rolesBlock(f){
 if(!f.isClub||f.community||!f.c)return '';
 const record=cm.rosterFor(f.c,{source:f.iso}),list=cm.slots(record),filled=list&&cm.fill(list);
 const head=`<h3>${svg('users')}Roles${filled?`<small>${filled.done} / ${filled.all} filled</small>`:''}</h3>`;
 if(!list)return `<section class="mt-sec">${head}<p class="mt-emptybox">Roles not posted yet. They show here after a leader pastes the WhatsApp roster.</p></section>`;
 const open=list.filter(x=>!x.who);
 return `<section class="mt-sec">${head}<div class="mt-bar" aria-hidden="true">${list.map(x=>`<i class="${x.who?'':'o'}"></i>`).join('')}</div>
  ${open.length?`<div class="mt-rchips">${open.map(x=>`<button type="button" data-mt="take" data-v="${H(x.label)}" aria-label="Copy a sign-up message for ${H(x.label)}">${svg('copy')}${H(x.label)}</button>`).join('')}</div>
  <p class="mt-note">Tap an open role to copy a ready message for the club’s WhatsApp group.</p>`:'<p class="mt-note">Every role is filled.</p>'}</section>`;
}
function peopleBlock(f){
 const rows=[];
 if(f.rec){
  if(f.rec.lead)rows.push([f.rec.lead,'Lead trainer']);
  if(f.rec.chair)rows.push([f.rec.chair,'Contest chair']);
  if(f.rec.chiefJudge)rows.push([f.rec.chiefJudge,'Chief judge']);
  if(f.rec.owner&&!f.rec.chair&&!f.rec.lead)rows.push([f.rec.owner,'Organiser']);
 }else if(f.community)rows.push([f.sp?.brand||f.sp?.clubName||'Toastmasters','Organiser']);
 else if(f.c)clubLeadershipSummary(f.c).slice(0,2).forEach(o=>rows.push([o.name,o.role.replace(/^Club /,''),phoneOfOfficer(f.c,o.name,o.role)]));
 if(!rows.length)return '';
 const title=f.community?'Organiser':f.e.kind==='TLI'?'Lead':'In charge';
 return `<section class="mt-sec"><h3>${svg(f.community?'flag':'user')}${title}</h3><ul class="mt-people">${rows.map(([name,role,phone])=>`<li><span class="mt-av">${H(initials(name))}</span><span><b>${H(name)}</b><small>${H(role)}</small></span>${phone?`<a class="ds-btn ds-m ds-quiet ds-ico" href="https://wa.me/${phone}" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp ${H(name)}">${svg('wa')}</a>`:''}</li>`).join('')}</ul></section>`;
}
function readyBlock(f){
 if(f.e.kind!=='TLI'||!f.rec||isMember())return '';
 const r=f.rec.ready||{};
 const items=[['Venue',r.venue],['Trainers',r.trainersNeeded>0&&r.trainers>=r.trainersNeeded],['Registration',r.registration],['Promotion',r.promotion]];
 return `<section class="mt-sec"><h3>${svg('list')}Ready?<small>${items.filter(x=>x[1]).length} / 4</small></h3><div class="mt-rchips">${items.map(([l,ok])=>`<span class="mt-pill ${ok?'good':'warn'}">${ok?svg('check'):''}${l}</span>`).join('')}</div></section>`;
}
function notesBlock(f){
 const notes=f.e.kind==='TLI'||f.e.kind==='Contest'?'':f.sp?.notes||f.e.notes||f.e.seriesNotes||'';
 return notes?`<section class="mt-sec"><h3>${svg('note')}Notes</h3><p class="mt-notes">${H(notes)}</p></section>`:'';
}
function footer(f,confirming,canDelete){
 if(confirming)return `<div class="mt-confirm" role="alertdialog" aria-labelledby="mtAsk"><b id="mtAsk">Delete “${H(f.name)}” on ${H(short(f.on))}?</b><p>It leaves the calendar for everyone. This can’t be undone.</p>
  <div><button type="button" class="ds-btn ds-m ds-quiet" data-mt="keep">Cancel</button><button type="button" class="ds-btn ds-m mt-dodel" data-mt="do-delete">${svg('trash')}<span>Delete</span></button></div></div>`;
 const leader=!isMember(),c=f.c;
 const meetings=leader&&f.isClub&&!f.community&&c&&meetingClubAllowedV725(c.number);
 const maps=!f.online&&f.venue&&!/not (available|listed)/i.test(f.venue)?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(f.venue+(f.city&&!f.venue.includes(f.city)?', '+f.city:'')):'';
 const go=(href,k,label)=>`<a class="ds-btn ds-m ds-pri" href="${H(href)}" target="_blank" rel="noopener noreferrer">${svg(k)}<span>${label}</span></a>`;
 const primary=f.e.kind==='TLI'&&leader?btn('school','Open in TLI','tli','ds-pri'):f.online&&f.link?go(f.link,'video','Join online'):maps?go(maps,'pin','Directions'):'';
 const second=c?ico('club','Club profile','club',c.number):f.listing?ico('link','Club page on Toastmasters','visit',f.listing.number):'';
 const bin=canDelete?ico('trash','Delete special meeting','ask','','ds-quiet mt-bin'):'',open=meetings?btn('slides','Open in Meetings','meetings',primary?'ds-quiet':'ds-pri'):'';
 return bin||second||open||primary?`<div class="mt-foot">${bin}<span class="mt-grow"></span>${second}${open}${primary}</div>`:'';
}
function paintSheet(){
 const {event:e,confirm:confirming}=open_,f=facts(e);
 const del=window.hdgSpecialDelete&&window.hdgSpecialDelete(e);
 const number=f.listing?f.listing.number:f.c?.number;
 const sub=f.community?'':f.isClub?[areaBadge(f.listing?(f.listing.own?.area||f.listing.area):f.c?.area),H([f.special&&f.c?f.c.name:number?`Club ${clubNo(number)}`:'',f.online?'Online':f.city,e.extraSeries?e.parentClubName:''].filter(Boolean).join(' · '))].join('')
  :[...String(f.rec?.areas||f.rec?.area||e.area||'').split(/[,;/]+/).map(x=>x.trim()).filter(x=>/^G\d+$/i.test(x)).map(areaBadge),H(f.rec?.type||'')].join(' ');
 open_.actions={
  take:v=>cm.copyText(cm.signMessage(v,{source:f.iso},cm.signName()),'Copied'),
  ics:()=>{
   if(f.rec?.date&&typeof downloadCommunityEvent==='function')return downloadCommunityEvent(e.kind,f.rec.id);
   if(f.sp)return downloadSpecialMeetingIcs(f.sp.id);
   cm.saveIcs({title:`${f.name} — meeting`,date:f.on,start:clock(f.e.time),end:clock(f.end),location:f.online?'Online':f.venue,timezone:f.zone,ianaTimezone:f.listing?.d?.ianaTimezone||cm.IANA[f.zone]},`meeting-${norm(number)}-${f.on}`);
  },
  club:v=>{closeSheet();openClubDirectory(v);},
  visit:v=>district87VisitClub(v),
  tli:()=>{closeSheet();document.querySelector('.nav [data-tab="tli"]')?.click();},
  meetings:()=>{closeSheet();window.hdgOpenMeeting(f.c.number,f.iso);},
  ask:()=>{open_.confirm=true;paintSheet();dlg.querySelector('[data-mt="keep"]')?.focus();},
  keep:()=>{open_.confirm=false;paintSheet();dlg.querySelector('[data-mt="ask"]')?.focus();},
  'do-delete':()=>{if(del){del();if(!(db.database?.specialMeetings||[]).some(s=>s.id===e.specialId)){closeSheet();cm.drawCalendarCard();cm.drawSide();cm.toast('Deleted');}}},
  close:closeSheet
 };
 keepTip(document.body);
 dlg.innerHTML=`<div class="mt-grab" aria-hidden="true"></div>
  <header><div><p class="mt-eyebrow">${f.dot?`<span class="mt-dot" style="background:${f.dot}"></span>`:''}Calendar · ${H(f.type)}</p><h2 id="mtSheetTitle">${H(f.name)}</h2>${sub.trim()?`<p class="mt-sub">${sub}</p>`:''}</div>
   ${statusPill(f.e,f.on,f.zone)}${ico('x','Close','close')}</header>
  <div class="mt-body">${whenBlock(f)}${whereBlock(f)}${readyBlock(f)}${rolesBlock(f)}${peopleBlock(f)}${notesBlock(f)}</div>${footer(f,confirming,!!del)}`;
 keepTip(dlg);
}
function openSheet(event,confirming){
 const opener=dlg.open?open_?.opener:document.activeElement;
 open_={event,confirm:!!confirming,opener};
 paintSheet();
 if(!dlg.open)dlg.showModal();
 dlg.querySelector(confirming?'[data-mt="keep"]':'[data-mt="close"]')?.focus({preventScroll:true});
}
dlg.addEventListener('click',e=>{
 if(e.target===dlg){closeSheet();return;}
 const b=e.target.closest('[data-mt]');if(b&&open_)open_.actions[b.dataset.mt]?.(b.dataset.v||'');
});
dlg.addEventListener('cancel',e=>{e.preventDefault();closeSheet();});
window.addEventListener('hashchange',closeSheet);

/* every calendar item comes through here (the old pop-up hands over to it) */
window.hdgMeetingSheet=function(e,y,m,day,confirming){
 if(!e)return;
 const iso=e.iso||`${y}-${String(m+1).padStart(2,'0')}-${String(day||e.day).padStart(2,'0')}`;
 openSheet({...e,iso},confirming);
};
/* a club's next meeting as a calendar item: from the calendar when it has it, else from the public listing */
function calendarItem(number,iso){
 const d=dateOf(iso);
 return cm.monthItems(d.getFullYear(),d.getMonth(),'Club meeting').filter(x=>!x.communityEvent&&norm(x.clubNumber)===norm(number)&&x.iso===iso)[0]||null;
}
window.hdgSheetForClub=function(number){
 const x=cm.clubRow(number);if(!x||!x.next)return;
 const item=x.own&&calendarItem(x.own.number,x.next);
 if(item){openSheet(item,false);return;}
 const hours=meetingHours(x.schedule),zone=window.hdgClubZone(x);
 openSheet({kind:'Club meeting',listing:x,clubNumber:x.number,title:x.name,iso:x.next,time:hours.start,endTime:hours.end,timezone:zone},false);
};
/* map: a club with a coming meeting opens its sheet; one without still opens its profile */
$('communityDivisionMap')?.addEventListener('click',e=>{
 const b=e.target.closest('.dmap-club,.cm-online button');if(!b)return;
 const no=b.dataset.v||(b.getAttribute('onclick')||'').match(/'(\d+)'/)?.[1],c=clubByNumber(no),m=c&&cm.nextMeeting(c);
 const item=m&&calendarItem(c.number,m.iso);
 if(!item)return;
 e.preventDefault();e.stopPropagation();
 openSheet(item,false);
},true);

window.hdg767Route(location.hash==='#club-meetings');
})();
