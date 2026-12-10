/* v715: guided contest editor. This block replaces v663's openContest and saveContest and runs inside the same closure,
   so it uses the shared drawer, field helpers and dirty check. The saved record keeps its shape; the only new fields are
   optional: meetingLink, chairLink and chiefJudgeLink (and leadLink on TLI sessions). A link is {id, name}: id is a short
   hash of the member key (so no member ID travels with the record), name is what was saved, and the link only counts
   while the saved name is unchanged. Area and Division contests are in person (TI rule); only Club contests can be online. */
const AUTO_DAYS={venue:60,judge:42,registration:28};
const norm715=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
function hash715(s){let h=2166136261;for(const ch of String(s||'')){h^=ch.codePointAt(0);h=Math.imul(h,16777619);}return 'm'+(h>>>0).toString(36);}
function people715(){
 const roles=new Map();
 for(const o of (db.officerRecords||[]))if(!o.past){const r=String(o.role||'').trim();if(!r)continue;for(const k of [o.memberId&&'i:'+norm715(o.memberId),'n:'+norm715(o.name)])if(k&&!roles.has(k))roles.set(k,r);}
 const map=new Map();
 for(const m of (db.memberRecords||db.database?.memberRecords||[])){
  const name=String(m.name||'').trim();if(!name)continue;
  const k=memberIdentityKeyFromRecord(m);
  let p=map.get(k);
  if(!p){p={name,id:hash715(m.key),key:m.key,keys:[m.key],club:'',area:'',nicks:[],zh:'',mid:String(m.memberId||''),dtm:false,role:''};map.set(k,p);
   p.dtm=memberDesignation(m)==='DTM';p.role=roles.get('i:'+norm715(m.memberId))||roles.get('n:'+norm715(name))||'';p.nicks=memberNicknames(m);p.zh=memberChineseName(m);}
  else p.keys.push(m.key);
  if(!p.club||m.active!==false&&!m.pastMember){const c=(db.clubs||[]).find(c=>norm715(c.number).replace(/^0+/,'')===norm715(m.clubNumber).replace(/^0+/,''));p.club=c?.name||m.clubName||p.club;p.area=c?.area||m.area||p.area;p.key=m.key;}
 }
 return [...map.values()];
}
const byLink715=(list,id)=>list.find(p=>p.id===id||p.keys.some(k=>hash715(k)===id))||null;
function search715(list,q,judge){
 const n=norm715(q);if(!n)return [];
 const hits=[];
 for(const p of list){
  const names=[p.name,...p.nicks,p.zh].filter(Boolean).map(norm715);
  const tier=names.some(x=>x.startsWith(n)||x.split(/\s+/).some(w=>w.startsWith(n)))?0
   :n.length>1&&names.some(x=>x.includes(n))?1
   :n.length>1&&(norm715(p.club).includes(n)||norm715(p.mid).includes(n))?2:9;
  if(tier<9)hits.push([p,tier,p.dtm?0:p.role?1:2]);
 }
 hits.sort((a,b)=>judge?(a[2]-b[2]||a[1]-b[1]||a[0].name.localeCompare(b[0].name)):(a[1]-b[1]||a[2]-b[2]||a[0].name.localeCompare(b[0].name)));
 return hits.map(h=>h[0]);
}
function exact715(list,q,loose){
 const n=norm715(q);if(!n)return null;
 let hit=list.filter(p=>[p.name,...p.nicks,p.zh].filter(Boolean).some(x=>norm715(x)===n));
 if(!hit.length&&loose&&n.length>2)hit=search715(list,q).filter(p=>[p.name,...p.nicks,p.zh].filter(Boolean).some(x=>norm715(x).includes(n)));
 return hit.length===1?hit[0]:null;
}
const initials715=n=>String(n).split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase();
const where715=p=>[p.club,p.area].filter(Boolean).join(' · ');
function linkOf715(rec,field){const l=rec?.[field+'Link'];return l&&l.id&&l.name===rec[field]?l:null;}
function personField(id,label,value,link){
 return `<div class="v663-f full v715-person"><span><label for="${id}">${label}</label></span>
  <input id="${id}" type="text" value="${H(value||'')}" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="${id}List" aria-autocomplete="list" placeholder="Search a member or type a name">
  <input id="${id}Link" type="text" value="${H(link?JSON.stringify(link):'')}" hidden tabindex="-1" aria-hidden="true">
  <div class="v715-chip" hidden></div>
  <div class="v715-list" id="${id}List" role="listbox" aria-label="${H(label)} suggestions" hidden></div>
  <div class="v715-hint"></div></div>`;
}
function readLink715(id){try{return JSON.parse(val(id+'Link')||'null');}catch(_){return null;}}
/* an inline list under a text field (in the flow, so the drawer can never cover or clip it) */
function combo715(input,list,items,draw,pick){
 let rows=[],at=-1;
 const close=()=>{list.hidden=true;rows=[];at=-1;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');};
 const mark=()=>{[...list.children].forEach((b,i)=>b.setAttribute('aria-selected',String(i===at)));const b=list.children[at];if(b){input.setAttribute('aria-activedescendant',b.id);b.scrollIntoView({block:'nearest'});}};
 const open=()=>{rows=items(input.value);at=-1;if(!rows.length){close();return;}
  list.innerHTML=rows.map((r,i)=>`<button type="button" role="option" aria-selected="false" tabindex="-1" id="${input.id}Opt${i}" data-i="${i}">${draw(r)}</button>`).join('');
  list.hidden=false;input.setAttribute('aria-expanded','true');list.scrollIntoView({block:'nearest'});};
 const choose=i=>{const r=rows[i];if(!r)return;close();pick(r);};
 input.addEventListener('input',open);
 input.addEventListener('focus',open);
 input.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==input)close();},120));
 input.addEventListener('keydown',e=>{
  if(list.hidden){if(e.key==='ArrowDown'){e.preventDefault();open();}return;}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();at=e.key==='ArrowDown'?(at+1)%rows.length:(at<=0?rows.length-1:at-1);mark();}
  else if(e.key==='Enter'){e.preventDefault();choose(at<0?0:at);}
  else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}      /* the list closes before the drawer does */
  else if(e.key==='Tab')close();
 });
 list.addEventListener('mousedown',e=>e.preventDefault());
 list.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('[data-i]');if(b)choose(+b.dataset.i);});
 return {close};
}
function wirePerson(d,id,{judge,changed}={}){
 const input=$i(id),store=$i(id+'Link'),box=input.closest('.v715-person'),chip=box.querySelector('.v715-chip'),hint=box.querySelector('.v715-hint');
 const all=people715();
 let existing=!!input.value;
 const tell=()=>{d.__onInput?.(input);changed&&changed();};
 const link=p=>{input.value=p.name;store.value=JSON.stringify({id:p.id,name:p.name});paint();tell();};
 const paint=()=>{
  const l=readLink715(id),p=l&&l.name===input.value?byLink715(all,l.id):null;
  hint.textContent='';chip.hidden=!p;input.hidden=!!p;
  if(p){input.value=p.name;store.value=JSON.stringify({id:l.id,name:p.name});
   chip.innerHTML=`<span class="v715-ok" aria-hidden="true">✓</span><span class="v715-who"><b>${H(p.name)}</b><small>${H(where715(p))||'Member'}</small></span><button type="button" aria-label="Unlink ${H(p.name)}">×</button>`;
   chip.querySelector('button').addEventListener('click',e=>{e.stopPropagation();store.value='';existing=false;paint();tell();input.focus();});return;}
  if(l)store.value='';
  const typed=input.value.trim();if(!typed)return;
  const m=exact715(all,typed,!existing);
  if(m){hint.innerHTML=`<button type="button" class="v715-suggest">${existing?'Looks like':'Link to'} <b>${H(m.name)}</b>${where715(m)?', '+H(m.club):''}${existing?', link?':'?'}</button>`;
   hint.firstElementChild.addEventListener('click',e=>{e.stopPropagation();link(m);});}
  else hint.innerHTML='<span class="v715-tag">Not a member in the directory, saved as typed</span>';
 };
 combo715(input,box.querySelector('.v715-list'),q=>search715(all,q,judge).slice(0,8),
  p=>`<span class="v715-av" aria-hidden="true">${H(initials715(p.name))}</span><span class="v715-who"><b>${H(p.name)}</b><small>${H(where715(p))}</small></span>${p.dtm||p.role?`<span class="v715-role">${H(p.dtm?'DTM':p.role)}</span>`:''}`,link);
 input.addEventListener('input',()=>{existing=false;store.value='';hint.textContent='';});
 input.addEventListener('focus',()=>{hint.textContent='';});
 input.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==input&&box.isConnected)paint();},140));
 paint();
}
/* cards: a linked person shows the directory name and opens the member profile */
window.hdgV715Profile=id=>{const p=byLink715(people715(),id);if(p){try{showMemberDetail(p.key);}catch(_){}}};
function cardPerson715(c,field){
 const l=linkOf715(c,field),p=l?byLink715(people715(),l.id):null;
 return p?`<button type="button" class="v715-profile" onclick="hdgV715Profile('${p.id}')">${H(p.name)}</button>`:H(c[field]||'Not assigned');
}

/* ---------- Contests ---------- */
const areaCodes715=()=>(db.areas||[]).map(a=>a.code).filter(Boolean);
const division715=()=>(areaCodes715()[0]||'G1').replace(/\d+.*$/,'')||'G';
const parseAreas715=text=>areaCodes715().filter(a=>new RegExp('(^|[^A-Za-z0-9])'+a+'($|[^0-9])','i').test(String(text||'')));
const andList715=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' & '+a[a.length-1];
function suggestName715(level,areas,date){
 if(level==='Division'){let y;if(date)y=+date.slice(0,4);else{const n=new Date();y=n.getMonth()>=6?n.getFullYear()+1:n.getFullYear();}return `Division ${division715()} Contest ${y}`;}
 if(level==='Club')return areas.length?`Club Contest (${andList715(areas)})`:'Club Contest';
 if(areas.length>1)return `Joint Area ${andList715(areas)} Contest`;
 return areas.length?`Area ${areas[0]} Contest`:'Area Contest';
}
function dayOf715(iso,minus){const [y,m,dd]=String(iso).split('-').map(Number);const t=new Date(y,m-1,dd);t.setDate(t.getDate()-(minus||0));return t;}
const short715=t=>t.toLocaleDateString('en-GB',{day:'numeric',month:'short'});
const today715=()=>{const n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate());};
const plus715=(time,h)=>{const [a,b]=time.split(':').map(Number);const t=Math.min(a*60+b+h*60,23*60+59);return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');};
function cityMap715(){const m=new Map();for(const c of (db.clubs||[])){const city=String(c.city||'').trim();if(city&&!m.has(norm715(city)))m.set(norm715(city),{city,island:String(c.island||'').trim()});}return m;}
const suggestField715=(id,label,value,ph)=>`<div class="v663-f full v715-person"><span><label for="${id}">${label}</label></span><input id="${id}" type="text" value="${H(value||'')}" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="${id}List" aria-autocomplete="list" placeholder="${H(ph)}"><div class="v715-list" id="${id}List" role="listbox" aria-label="${H(label)} suggestions" hidden></div></div>`;
const numField715=(id,label,value)=>`<div class="v663-f full v715-num"><span><label for="${id}">${label}</label></span><input id="${id}" type="text" inputmode="numeric" autocomplete="off" value="${num(value)||''}" placeholder="0"><div class="v715-hint" id="${id}Hint"></div></div>`;
const timeField715=(id,label,value)=>`<div class="v663-f v715-time"><span><label for="${id}">${label}</label></span><span class="v715-timebox"><input id="${id}" type="time" value="${H(value||'')}"><i aria-hidden="true">Not set</i></span></div>`;

function openContest(id,tab){
 if(typeof db==='undefined')return;
 const u=user();
 const c=id?(db.contests||[]).find(x=>x.id===id):null;
 if(id&&(!c||!contestAllowed(c,u)))return;
 const s=c||{level:'Area',status:'Planning',mode:'In-person',area:u.role==='area-director'?u.area:''};
 const d=makeDialog('v663Editor');if(!canSwitch(d))return;
 const codes=areaCodes715();
 const levels=u.role==='area-director'?['Club','Area']:['Club','Area','Division'];
 const level=s.level||'Area';
 let picked=parseAreas715(s.coverage);if(!picked.length&&s.area&&codes.includes(s.area))picked=[s.area];
 const online=s.mode&&s.mode!=='In-person';
 const venueShown=/^online$/i.test(s.venue||'')?'':s.venue;
 const details=
  F.sec('Contest',
   F.seg('level','Level',level,levels)+
   `<div class="v663-f full" id="v715AreasBox"><span>Areas taking part</span><div class="v715-chips" role="group" aria-label="Areas taking part">${codes.map(a=>`<button type="button" class="v715-area" data-area="${a}" aria-pressed="${picked.includes(a)}">${a}</button>`).join('')}</div><div class="v715-hint" id="v715AreasHint"></div></div>
    <input id="v715Areas" type="text" value="${H(picked.join(','))}" hidden tabindex="-1" aria-hidden="true">`+
   F.text('v663CTitle','Contest name',s.title||suggestName715(level,picked,s.date),{req:1,full:1})+
   `<div class="v663-f full v715-tight" id="v715NameHint"></div>`+
   F.seg('status','Status',s.status||'Planning',CONTEST_STATUS))+
  F.sec('Date and time',F.text('v663CDate','Date',s.date,{type:'date',full:1})+`<div class="v663-f full v715-tight" id="v715DateHint"></div>`+
   timeField715('v663CStart','Starts',s.start)+timeField715('v663CEnd','Ends',s.end)+
   `<div class="v663-f full v715-chips v715-tight">${['09:00','13:00','18:30'].map(t=>`<button type="button" class="v715-preset" data-time="${t}">Start ${t}</button>`).join('')}</div>`+
   `<div class="v663-f full" id="v715WindowBox"><span><label for="v663CWindow">Planned window</label></span><input id="v663CWindow" type="text" value="${H(s.targetWindow||'')}" placeholder="e.g. End Mar 2027"><div class="v715-hint">Shown until a date is set.</div></div>`)+
  F.sec('Place',
   `<div class="v663-f full" id="v715FormatFixed"><span class="v715-fixed">In person (required for Area and Division contests)</span>${online&&level!=='Club'?`<span class="v715-warn" id="v715Warn">Area and Division contests must be in person <button type="button" class="v715-fix">Set to in person</button></span>`:''}</div>
    <div class="v663-f full" id="v715FormatBox">${F.seg('mode','Format',level==='Club'?(s.mode||'In-person'):'In-person',['In-person','Online','Hybrid'])}</div>
    <div class="v663-f full" id="v715LinkBox"><span><label for="v715Link">Meeting link</label></span><input id="v715Link" type="url" value="${H(s.meetingLink||'')}" placeholder="https://" autocomplete="off"></div>`+
   `<div class="v715-wrap full" id="v715VenueBox">${suggestField715('v663CVenue','Venue',venueShown,'Venue name or TBA')}</div>`+
   `<div class="v715-wrap full" id="v715CityBox">${suggestField715('v663CCity','City',s.city,'City')}<div class="v715-hint" id="v715IslandNote"></div></div>`+
   `<div class="v663-f full" id="v715IslandBox"><span><label for="v663CIsland">Island / region</label></span><input id="v663CIsland" type="text" value="${H(s.island||'')}"></div>`)+
  F.sec('Notes',F.area('v663CNotes','Notes / next action',s.notes,{rows:4}));
 const team=
  F.sec('Contest team',personField('v663CChair','Contest Chair',s.chair,linkOf715(s,'chair'))+personField('v663CJudge','Chief Judge',s.chiefJudge,linkOf715(s,'chiefJudge')))+
  F.sec('Expected numbers',numField715('v663CContestants','Contestants',s.contestants)+numField715('v663CAttendance','Attendance',s.attendance))+
  `<section class="v663-sec"><h3>Readiness</h3><div class="v663-meter"><i id="v663CMeter"></i></div><p id="v663CMeterText"></p><div class="v663-grid">${F.check('v663CVenueOk','Venue confirmed',s.venueConfirmed,'Booked and paid')+F.check('v663CJudgesOk','Judges confirmed',s.judgesConfirmed,'Chief Judge has the full panel')+F.check('v663CContestantsOk','Contestants confirmed',s.contestantsConfirmed,'Every Area or club winner has replied')+F.check('v663CPromoOk','Promotion ready',s.promoReady,'Poster and registration link are out')}</div></section>`;
 const pick=[['','＋ New contest'],...roleScopedContests(u).filter(x=>contestAllowed(x,u)).sort(byDate).map(x=>[x.id,`${x.title}${x.date?' · '+pretty(x.date):x.targetWindow?' · '+x.targetWindow:''}`])];
 setup(d,{kicker:c?`${c.level||''} contest`:'New contest',title:c?c.title:'Add a contest',sub:c?[typeof contestScheduleLabel==='function'?contestScheduleLabel(c):'',c.venue&&c.venue!=='TBA'?c.venue:'',c.city].filter(Boolean).join(' · '):'',
  pick,pickValue:c?c.id:'',tabs:[['details','Details'],['team','Team & readiness']],tab,
  body:`<div class="v715-next" id="v715Next"></div><div data-panel="details">${details}</div><div data-panel="team" hidden>${team}</div>`,del:!!c});
 d.classList.add('v715');

 const lv=()=>segVal(d,'level')||level;
 const areas=()=>val('v715Areas').split(',').filter(Boolean);
 const mode=()=>lv()==='Club'?(segVal(d,'mode')||'In-person'):'In-person';
 const setSeg=(name,v)=>d.querySelectorAll(`.v663-seg[data-name="${name}"] button`).forEach(b=>b.setAttribute('aria-checked',String(b.dataset.v===v)));
 const suggested=()=>suggestName715(lv(),areas(),val('v663CDate'));
 let autoName=!c||s.title===suggested(),clubMode=level==='Club'?(s.mode||'In-person'):'In-person',lastLevel=level,autoEnd=false,warned=online&&level!=='Club';
 const expected=()=>{
  if(lv()==='Division')return {n:codes.length,why:'one winner from each Area'};
  if(lv()==='Area'){const a=areas(),n=(db.clubs||[]).filter(k=>a.includes(k.area)&&!/suspend|closed/i.test(k.status||'')).length;return n?{n,why:'one per club in '+a.join(' + ')}:null;}
  return null;
 };
 const ready=['v663CVenueOk','v663CJudgesOk','v663CContestantsOk','v663CPromoOk'];
 const placeSet=()=>mode()==='Online'?!!val('v715Link').trim():!!val('v663CVenue').trim()&&!/^tba$/i.test(val('v663CVenue').trim());
 const refresh=()=>{
  const L=lv(),M=mode(),date=val('v663CDate');
  /* areas */
  $i('v715AreasBox').hidden=L==='Division';
  const ah=$i('v715AreasHint');ah.textContent=L==='Area'&&areas().length>1?'Joint contest: no single main Area.':L==='Area'&&!areas().length?'Pick the Areas taking part.':'';
  /* name */
  const title=$i('v663CTitle');if(autoName&&document.activeElement!==title)title.value=suggested();
  $i('v715NameHint').innerHTML=title.value.trim()!==suggested()?`<button type="button" class="v715-link v715-usename">Use suggested: ${H(suggested())}</button>`:'';
  /* date */
  let when='';if(date){const t=dayOf715(date),n=Math.round((t-today715())/864e5);when=`${t.toLocaleDateString('en-GB',{weekday:'long'})} · ${n===0?'today':n===1?'tomorrow':n>0?`in ${n} days`:n===-1?'yesterday':`${-n} days ago`}`;}
  $i('v715DateHint').textContent=when;$i('v715WindowBox').hidden=!!date;
  d.querySelectorAll('.v715-time').forEach(f=>f.classList.toggle('is-empty',!f.querySelector('input').value&&!f.querySelector('input').validity.badInput));
  /* place */
  $i('v715FormatFixed').hidden=L==='Club';$i('v715FormatBox').hidden=L!=='Club';
  $i('v715LinkBox').hidden=M==='In-person';$i('v715VenueBox').hidden=M==='Online';
  $i('v715CityBox').hidden=M==='Online';
  const map=cityMap715().get(norm715(val('v663CCity')));
  if(map&&map.island&&val('v663CIsland')!==map.island&&$i('v663CIsland').dataset.typed!=='1')$i('v663CIsland').value=map.island;
  const known=!!(map&&map.island&&val('v663CIsland')===map.island);
  $i('v715IslandBox').hidden=M==='Online'||known||!val('v663CCity').trim();
  $i('v715IslandNote').textContent=known&&norm715(map.island)!==norm715(val('v663CCity'))?`Island / region: ${map.island} (filled from the city)`:'';
  /* numbers */
  const x=expected(),have=num(val('v663CContestants'));
  $i('v663CContestantsHint').innerHTML=x?`<span>Suggested: ${x.n} (${H(x.why)})</span>${have!==x.n?` <button type="button" class="v715-link v715-usenum" data-n="${x.n}">Use</button>`:''}`:'';
  /* readiness follows the fields */
  const gate=(id,ok,need,info)=>{const b=$i(id);const on=b.getAttribute('aria-pressed')==='true';b.disabled=!ok&&!on;b.querySelector('small').textContent=ok?info:need;};
  gate('v663CVenueOk',placeSet(),M==='Online'?'Add the meeting link first':'Set a venue first','Booked and paid');
  gate('v663CJudgesOk',!!val('v663CJudge').trim(),'Set a Chief Judge first','Chief Judge has the full panel');
  gate('v663CContestantsOk',true,'',x?`${have} of ${x.n} expected`:have?`${have} entered`:'Every winner has replied');
  const k=ready.filter(pressed).length;
  $i('v663CMeter').style.width=(k*25)+'%';$i('v663CMeterText').textContent=`${k} of 4 ready`;
  const tb=d.querySelector('.v663-tabs [data-tab="team"]');if(tb)tb.textContent=`Team & readiness · ${k}/4`;
  next(k,date);
  /* save only when something changed */
  const dirty=!!d.__dirty?.();d.classList.toggle('v715-dirty',dirty);
  d.querySelector('.v663-save').disabled=!dirty;
 };
 const next=(k,date)=>{
  const out=[],status=segVal(d,'status'),done=/^(completed|postponed)$/i.test(status);
  const item=(act,text,late)=>out.push(`<button type="button" class="v715-step${late?' is-late':''}" data-step="${act}">${H(text)}</button>`);
  if(!done&&date){
   const t=dayOf715(date),now=today715();
   if(t<now)item('completed','The date has passed: mark Completed?');
   else{
    const by=days=>{const x=dayOf715(date,days);return [short715(x),x<now];};
    if(!pressed('v663CVenueOk')){const [on,late]=by(AUTO_DAYS.venue);item('venue',`Confirm venue by ${on}${late?' (overdue)':` (${AUTO_DAYS.venue} days before)`}`,late);}
    if(!val('v663CJudge').trim()){const [on,late]=by(AUTO_DAYS.judge);item('judge',`Name a Chief Judge by ${on}${late?' (overdue)':''}`,late);}
    if(status!=='Registration open'){const [on,late]=by(AUTO_DAYS.registration);item('registration',`Open registration by ${on}${late?' (now due)':''}`,late);}
   }
  }
  if(!done&&k===4&&status!=='Confirmed'&&!(date&&dayOf715(date)<today715()))item('confirmed','All 4 ready: mark Confirmed?');
  $i('v715Next').innerHTML=out.length?`<span>Next steps</span>${out.join('')}`:!date&&!done?'<span>Next steps</span><button type="button" class="v715-step" data-step="date">Set a date to see deadlines</button>':'';
 };
 const go=(tabName,fieldId)=>{showTab(d,tabName);const el=$i(fieldId);if(!el)return;const t=el.hidden?el.closest('.v715-person')?.querySelector('.v715-chip button'):el;(t||el).focus();(t||el).scrollIntoView({block:'center'});};
 d.__onClick=e=>{
  const t=e.target.closest('button');if(!t)return;
  if(t.matches('.v715-area')){
   const a=t.dataset.area;let list=areas();
   if(lv()==='Club')list=list.includes(a)?[]:[a];
   else list=list.includes(a)?list.filter(x=>x!==a):[...list,a];
   list=codes.filter(x=>list.includes(x));$i('v715Areas').value=list.join(',');
   d.querySelectorAll('.v715-area').forEach(b=>b.setAttribute('aria-pressed',String(list.includes(b.dataset.area))));
  }else if(t.matches('.v715-usename')){autoName=true;$i('v663CTitle').value=suggested();}
  else if(t.matches('.v715-preset')){$i('v663CStart').value=t.dataset.time;if(!val('v663CEnd')||autoEnd||val('v663CEnd')<=t.dataset.time){$i('v663CEnd').value=plus715(t.dataset.time,3);autoEnd=true;}}
  else if(t.matches('.v715-usenum'))$i('v663CContestants').value=t.dataset.n;
  else if(t.matches('.v715-fix')){warned=false;$i('v715Warn')?.remove();d.__fixed=true;}
  else if(t.matches('.v715-step')){
   const k=t.dataset.step;
   if(k==='venue'){go('details',mode()==='Online'?'v715Link':'v663CVenue');}
   else if(k==='judge')go('team','v663CJudge');
   else if(k==='date')go('details','v663CDate');
   else setSeg('status',k==='completed'?'Completed':k==='confirmed'?'Confirmed':'Registration open');
  }else return;
  refresh();
 };
 d.__extraSnap=()=>d.__fixed?'fixed':'';
 d.__fixed=false;
 d.__onInput=el=>{
  if(el?.id==='v663CTitle')autoName=el.value.trim()===suggested();
  if(el?.id==='v663CStart'&&el.value&&(!val('v663CEnd')||autoEnd)){$i('v663CEnd').value=plus715(el.value,3);autoEnd=true;}
  if(el?.id==='v663CEnd')autoEnd=false;
  if(el?.id==='v663CIsland')el.dataset.typed='1';
  if(el?.id==='v663CCity')delete $i('v663CIsland').dataset.typed;
  if(el?.id==='v663CVenue'||el?.id==='v715Link'){if(!placeSet())$i('v663CVenueOk').setAttribute('aria-pressed','false');}
  if(el?.id==='v663CJudge'&&!val('v663CJudge').trim())$i('v663CJudgesOk').setAttribute('aria-pressed','false');
  const L=lv();
  if(L!==lastLevel){
   /* format and link stay in the draft, so switching back to Club restores them */
   if(lastLevel==='Club'){clubMode=segVal(d,'mode')||'In-person';setSeg('mode','In-person');}
   if(L==='Club'){setSeg('mode',clubMode);$i('v715Warn')?.remove();warned=false;}
   lastLevel=L;
  }
  refresh();
 };
 d.__onPick=v=>openContest(v||null,d.__tab);
 d.__onSave=()=>saveContest(d,c,{level:lv(),areas:areas(),mode:mode(),coverage0:s.coverage||''});
 d.__onDelete=()=>{if(!c)return;deleteContest(c.id);if(!(db.contests||[]).some(x=>x.id===c.id)){d.__dirty=null;d.close();toast('Contest deleted');try{render();}catch(_){}}};
 wirePerson(d,'v663CChair',{changed:()=>refresh()});
 wirePerson(d,'v663CJudge',{judge:true,changed:()=>{if(!val('v663CJudge').trim())$i('v663CJudgesOk').setAttribute('aria-pressed','false');refresh();}});
 const used=[...new Set((db.contests||[]).map(x=>String(x.venue||'').trim()).filter(v=>v&&!/^(tba|online)$/i.test(v)))];
 const plain=(sel,get)=>{const input=$i(sel);combo715(input,$i(sel+'List'),q=>{const n=/^tba$/i.test(q.trim())?'':norm715(q);return get().filter(v=>norm715(v)!==n&&norm715(v).includes(n)).slice(0,8);},v=>`<span class="v715-who"><b>${H(v)}</b></span>`,v=>{input.value=v;d.__onInput(input);});};
 plain('v663CVenue',()=>used);
 plain('v663CCity',()=>[...cityMap715().values()].map(x=>x.city).sort());
 openDlg(d);
 refresh();armDirty(d);refresh();
}
function saveContest(d,c,st){
 const title=val('v663CTitle').trim();
 if(!title)return invalid(d,'details','v663CTitle','Add a contest name.');
 if(st.level==='Area'&&!st.areas.length&&!(c&&c.coverage))return invalid(d,'details','v663CTitle','Pick the Areas taking part.');
 const start=val('v663CStart'),end=val('v663CEnd');
 if(end&&!start)return invalid(d,'details','v663CStart','Add a start time, or clear the end time.');
 if(end&&start&&end<=start)return invalid(d,'details','v663CEnd','The end time must be after the start time.');
 const id=c?.id||uid();
 let coverage=st.level==='Division'?`Division ${division715()}`:st.areas.join(' + ');
 let area=st.level!=='Division'&&st.areas.length===1?st.areas[0]:'';
 if(!st.areas.length&&st.level!=='Division'){coverage=st.coverage0;area=c?.area||'';}
 const online=st.mode==='Online';
 const item={...(c||{}),id,level:st.level,area,coverage,owner:coverage||title,title,type:c?.type||'Multiple / Combined',categories:typeof CONTEST_CATEGORIES!=='undefined'?CONTEST_CATEGORIES:(c?.categories||[]),
  status:segVal(d,'status')||'Planning',targetWindow:val('v663CWindow').trim(),date:val('v663CDate'),start,end,mode:st.mode,
  city:online?'':val('v663CCity').trim(),island:online?'':val('v663CIsland').trim(),venue:online?'Online':val('v663CVenue').trim(),
  chair:val('v663CChair').trim(),chiefJudge:val('v663CJudge').trim(),contestants:num(val('v663CContestants')),attendance:num(val('v663CAttendance')),
  venueConfirmed:pressed('v663CVenueOk'),judgesConfirmed:pressed('v663CJudgesOk'),contestantsConfirmed:pressed('v663CContestantsOk'),promoReady:pressed('v663CPromoOk'),notes:val('v663CNotes')};
 const link=val('v715Link').trim();
 if(st.mode!=='In-person'&&link)item.meetingLink=link;else delete item.meetingLink;
 for(const [field,input] of [['chair','v663CChair'],['chiefJudge','v663CJudge']]){const l=readLink715(input);if(l&&l.name===item[field])item[field+'Link']=l;else delete item[field+'Link'];}
 db.contests=db.contests||[];
 const idx=db.contests.findIndex(x=>x.id===id);if(idx>=0)db.contests[idx]=item;else db.contests.push(item);
 d.__dirty=null;d.close();saveData();try{render();}catch(_){}
 toast('Contest saved');
}

