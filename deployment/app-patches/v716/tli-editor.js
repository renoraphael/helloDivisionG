/* v716: guided TLI session editor. Replaces v663's openTli, attendance list and saveTli inside the same closure.
   The saved session keeps its shape and attendance keys; the only new optional field is extraAttendees
   ([{name, clubNumber, link?}]) for people who are not in the officer list. Rounds follow the app's DCP goal 9 periods
   (June to August is TLI 1, November to February is TLI 2). Club status follows v702: 4 officers at both rounds earns it,
   3 or more at both is "Almost there". */
const TLI_NEED=4;
function roundSuggest716(date){
 const m=date?+date.slice(5,7):new Date().getMonth()+1;
 if(m>=6&&m<=8)return {round:'tli1',inside:true};
 if(m>=11||m<=2)return {round:'tli2',inside:true};
 return {round:m>=9?'tli1':'tli2',inside:false};
}
function zoneOfRegion716(region){
 const r=String(region||'').toLowerCase();if(!r)return '';
 if(/maluku|papua/.test(r))return 'WIT';
 if(/bali|nusa tenggara|sulawesi|gorontalo|(south|east|north) kalimantan/.test(r))return 'WITA';
 if(/java|jakarta|banten|yogyakarta|sumatra|sumatera|riau|aceh|lampung|jambi|bengkulu|bangka|(west|central) kalimantan/.test(r))return 'WIB';
 return '';
}
function region716(city){
 const n=norm715(city);if(!n)return '';
 const club=cityMap715().get(n);if(club?.island)return club.island;
 const hit=Object.entries(tliDistrictLocalities).find(([c])=>norm715(c)===n);return hit?hit[1]:(n==='bali'?'Bali':'');
}
function zoneSuggest716(city,areas){
 const z=zoneOfRegion716(region716(city));if(z)return z;
 if(String(city||'').trim())return '';
 const zones=new Set((db.clubs||[]).filter(c=>areas.includes(c.area)).map(c=>zoneOfRegion716(c.island)).filter(Boolean));
 return zones.size===1?[...zones][0]:'';
}
function tliName716(type,round,city,date){
 const place=String(city||'').trim();
 if(type==='Main TLI')return `Main TLI${round?' '+round.slice(3):''}${place?' · '+place:''}`;
 const when=date?short715(dayOf715(date)):'';
 /* without a city the wording keeps "TLI" away from the day number, which the app would read as a round */
 return [place?'Supplementary TLI':'Supplementary TLI session',place,when].filter(Boolean).join(' · ');
}
const hidden716=(id,value)=>`<input id="${id}" type="text" value="${H(value||'')}" hidden tabindex="-1" aria-hidden="true">`;

function openTli(id,tab){
 if(typeof db==='undefined')return;
 const u=user();
 const t=id?(db.tlis||[]).find(x=>x.id===id):null;
 if(id&&(!t||!relevantTliForRole(t,u)))return;
 const s=t||{type:'Supplementary TLI',status:'Planned',mode:'In-person',areas:u.role==='area-director'?u.area:''};
 const fr=fixedRound(s),d=makeDialog('v663Editor');if(!canSwitch(d))return;
 const confirmed=t&&typeof TLI_V252_CONFIRMED!=='undefined'&&TLI_V252_CONFIRMED[tliSemanticSlot(t)];
 const codes=areaCodes715();
 const areas0=areasOf(s.areas).filter(a=>codes.includes(a));
 const date0=tliDateValue(s.date||''),start0=s.start?tliTimeValue(String(s.start)):'',end0=s.end?tliTimeValue(String(s.end)):'';
 const round0=fr||(s.round==='none'?'none':roundOf(s));
 const suggestedRound=!round0;
 const round1=round0||roundSuggest716(date0).round;
 const type0=s.type||'Main TLI';
 const zone0=s.timezone||zoneSuggest716(s.city,areas0);
 const details=
  F.sec('Session',
   F.seg('ttype','Type',type0,['Main TLI','Supplementary TLI'])+hidden716('v663TType',type0)+
   F.text('v663TName','Session name',s.name||tliName716(type0,type0==='Main TLI'?round1:'',s.city,date0),{req:1,full:1})+
   `<div class="v663-f full v715-tight" id="v716NameHint"></div>`+
   F.seg('status','Status',s.status||'Planned',TLI_STATUS))+
  F.sec('Date and time',F.text('v663TDate','Date',date0,{type:'date',full:1})+`<div class="v663-f full v715-tight" id="v716DateHint"></div>`+
   timeField715('v663TStart','Starts',start0)+timeField715('v663TEnd','Ends',end0)+
   `<div class="v663-f full v715-chips v715-tight">${['09:00','13:00','18:00'].map(x=>`<button type="button" class="v715-preset" data-time="${x}">Start ${x}</button>`).join('')}</div>`+
   `<div class="v663-f full"><div class="v716-zone"><span id="v716ZoneText"></span><button type="button" class="v715-link v716-zonechange" aria-expanded="false">Change</button></div><div id="v716ZoneBox" hidden>${F.seg('tzone','Time zone',zone0,['WIB','WITA','WIT'])}</div>${hidden716('v663TZone',zone0)}</div>`)+
  F.sec('Place',
   F.seg('tmode','Format',s.mode||'In-person',['In-person','Hybrid','Online'])+hidden716('v663TMode',s.mode||'In-person')+
   `<div class="v715-wrap full">${suggestField715('v663TVenue','Venue or online link label',s.venue,'e.g. Meeting room name')}</div>`+
   `<div class="v715-wrap full">${suggestField715('v663TCity','City',s.city,'Start typing a city')}</div>`)+
  F.sec('Who it is for',
   `<div class="v663-f full"><span>Areas covered</span><div class="v715-chips" role="group" aria-label="Areas covered">${codes.map(a=>`<button type="button" class="v715-area" data-area="${a}" aria-pressed="${areas0.includes(a)}">${a}</button>`).join('')}</div><div class="v715-hint">Officers in these Areas appear on the attendance list.</div></div>`+hidden716('v663TAreas',s.areas||'')+
   personField('v663TLead','Lead / PIC',s.lead,linkOf715(s,'lead')))+
  F.sec('Results',numField715('v663TReg','Registered',s.registered)+numField715('v663TAtt','Total attendance',s.attendance)+numField715('v663TClubs','Clubs represented',s.clubs)+numField715('v663TOff','Officers trained',s.officers))+
  F.sec('Notes',F.area('v663TNotes','Notes / follow-up',s.notes,{rows:4,ph:'Anything to follow up after the session'}));
 const roundSeg=fr
  ?`<div class="v663-round">Counts toward <b>${ROUND_LABEL[fr]}</b> on each officer's record.</div>`
  :`<div class="v663-grid"><div class="v663-f full"><span>Counts toward</span><div class="v663-seg" role="radiogroup" aria-label="Counts toward" data-name="tround">${[['tli1','TLI 1'],['tli2','TLI 2'],['none','Not counted']].map(([v,l])=>`<button type="button" role="radio" aria-checked="${v===round1}" data-v="${v}">${l}</button>`).join('')}</div>${hidden716('v663TRound',round1)}<div class="v715-hint" id="v716RoundHint"></div></div></div>`;
 const att=`<section class="v663-sec"><h3>Officer attendance</h3>${roundSeg}
  <div class="v716-bar"><div id="v716Summary" role="status" aria-live="polite"></div><input type="search" id="v663AttSearch" class="v663-nosnap" placeholder="Search officer, nickname or club" aria-label="Search officers"></div>
  <div id="v663AttList" class="v716-list"></div>
  <div class="v663-att-bulk"><button type="button" class="btn ghost" data-bulk="no">Mark everyone not ticked as didn't attend</button></div></section>`;
 setup(d,{kicker:t?(t.type||'TLI session'):'New TLI session',title:t?t.name:'Add a TLI session',sub:t?[pretty(t.date)||'Date TBA',typeof tliTimeLabel==='function'?tliTimeLabel(t):''].filter(Boolean).join(' · '):'Main sessions already exist for each round; use this for supplementary sessions.',
  pick:tliPick(u),pickValue:t?t.id:'',tabs:[['details','Details'],['attendance','Officer attendance']],tab,
  body:`<div data-panel="details">${details}</div><div data-panel="attendance" hidden>${att}</div>`,del:t&&!confirmed});
 d.classList.add('v715','v716');
 d.__att=new Map();d.__att0=new Map();d.__recs=new Map();d.__fixedRound=fr;d.__sessionAttendance=t?.officerAttendance||{};
 d.__sid=t?t.id:'';d.__open=new Set();d.__extra=(t?.extraAttendees||[]).map(x=>({...x}));
 const extra0=JSON.stringify(d.__extra);
 d.__extraSnap=()=>[...d.__att].filter(([k,v])=>d.__att0.get(k)!==v).map(([k,v])=>k+'='+v).join(',')+(JSON.stringify(d.__extra)!==extra0?'+extra':'');
 const areas=()=>areasOf(val('v663TAreas'));
 const setSeg=(name,v)=>d.querySelectorAll(`.v663-seg[data-name="${name}"] button`).forEach(b=>b.setAttribute('aria-checked',String(b.dataset.v===v)));
 const suggested=()=>tliName716(val('v663TType'),val('v663TType')==='Main TLI'?(fr||(val('v663TRound')!=='none'?val('v663TRound'):'')):'',val('v663TCity'),val('v663TDate'));
 let autoName=!t||t.name===suggested(),autoEnd=false,autoZone=!s.timezone,roundByUser=!suggestedRound;
 const refresh=()=>{
  const name=$i('v663TName');if(autoName&&document.activeElement!==name)name.value=suggested();
  $i('v716NameHint').innerHTML=!confirmed&&name.value.trim()!==suggested()?`<button type="button" class="v715-link v715-usename">Use suggested: ${H(suggested())}</button>`:'';
  const date=val('v663TDate');
  let when='';if(date){const x=dayOf715(date),n=Math.round((x-today715())/864e5);when=`${x.toLocaleDateString('en-GB',{weekday:'long'})} · ${n===0?'today':n===1?'tomorrow':n>0?`in ${n} days`:n===-1?'yesterday':`${-n} days ago`}`;}
  $i('v716DateHint').textContent=when;
  d.querySelectorAll('.v715-time').forEach(f=>f.classList.toggle('is-empty',!f.querySelector('input').value&&!f.querySelector('input').validity.badInput));
  if(autoZone){const z=zoneSuggest716(val('v663TCity'),areas());$i('v663TZone').value=z;setSeg('tzone',z);}
  const zone=val('v663TZone');$i('v716ZoneText').textContent=zone?`Time zone: ${zone}${autoZone?(val('v663TCity').trim()?' (from the city)':' (from the Areas)'):''}`:'Time zone: not set';
  const hint=$i('v716RoundHint');
  if(hint){const x=roundSuggest716(date);hint.textContent=roundByUser?'':`Suggested from ${date?'the date':'today, until a date is set'}${x.inside?'':' (outside the usual training months)'}.`;}
  const dirty=!!d.__dirty?.();d.classList.toggle('v715-dirty',dirty);d.querySelector('.v663-save').disabled=!dirty;
 };
 d.__refresh=refresh;
 const people=()=>{renderAttendance(d);refresh();};
 d.__onInput=el=>{
  if(!el)return;
  const seg=el.closest?.('.v663-seg')?.dataset.name;
  if(seg==='ttype'){const v=el.dataset.v;if(v!==val('v663TType')){$i('v663TType').value=v;if(!d.__extraSnap().replace('+extra','')){d.__att.clear();d.__att0.clear();d.__recs.clear();}people();}}
  if(seg==='tmode')$i('v663TMode').value=el.dataset.v;
  if(seg==='tzone'){$i('v663TZone').value=el.dataset.v;autoZone=false;}
  if(seg==='tround'){$i('v663TRound').value=el.dataset.v;roundByUser=true;people();}
  if(el.id==='v663TName')autoName=el.value.trim()===suggested();
  if(el.id==='v663TDate'&&!roundByUser&&$i('v663TRound')){const x=roundSuggest716(el.value).round;if(x!==val('v663TRound')){$i('v663TRound').value=x;setSeg('tround',x);people();}}
  if(el.id==='v663TStart'&&el.value&&(!val('v663TEnd')||autoEnd)){$i('v663TEnd').value=plus715(el.value,3);autoEnd=true;}
  if(el.id==='v663TEnd')autoEnd=false;
  if(el.id==='v663AttSearch')renderAttendance(d);
  refresh();
 };
 d.__onClick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.matches('.v715-area')){
   const a=b.dataset.area;let list=areas();list=list.includes(a)?list.filter(x=>x!==a):[...list,a];list=codes.filter(x=>list.includes(x));
   $i('v663TAreas').value=list.join(', ');d.querySelectorAll('.v715-area').forEach(x=>x.setAttribute('aria-pressed',String(list.includes(x.dataset.area))));
   people();return;
  }
  if(b.matches('.v715-usename')){autoName=true;$i('v663TName').value=suggested();}
  else if(b.matches('.v715-preset')){$i('v663TStart').value=b.dataset.time;if(!val('v663TEnd')||autoEnd||val('v663TEnd')<=b.dataset.time){$i('v663TEnd').value=plus715(b.dataset.time,3);autoEnd=true;}}
  else if(b.matches('.v716-zonechange')){const box=$i('v716ZoneBox');box.hidden=!box.hidden;b.setAttribute('aria-expanded',String(!box.hidden));}
  else if(b.matches('.v716-toggle')){const club=b.closest('.v716-club'),k=club.dataset.club,body=club.querySelector('.v716-body');body.hidden=!body.hidden;b.setAttribute('aria-expanded',String(!body.hidden));body.hidden?d.__open.delete(k):d.__open.add(k);return;}
  else if(b.matches('.v716-tick')){
   const k=b.dataset.key,now=d.__att.get(k),was=d.__att0.get(k);
   d.__att.set(k,now===true?(was===true?false:was??null):true);countAttendance(d);
  }
  else if(b.matches('.v716-all')){
   const keys=[...b.closest('.v716-club').querySelectorAll('.v716-tick')].map(x=>x.dataset.key);
   const all=keys.every(k=>d.__att.get(k)===true);
   for(const k of keys){const was=d.__att0.get(k);d.__att.set(k,all?(was===true?false:was??null):true);}
   countAttendance(d);
  }
  else if(b.matches('.v716-drop')){d.__extra.splice(+b.dataset.i,1);renderAttendance(d);}
  else if(b.matches('[data-bulk]')){for(const p of d.__people||[]){const k=p.key+'|'+d.__round;if(d.__att.get(k)!==true)d.__att.set(k,false);}countAttendance(d);}
  else return;
  refresh();
 };
 d.__onPick=v=>openTli(v||null,d.__tab);
 d.__onSave=()=>saveTli(d,t);
 d.__onDelete=()=>{if(!t)return;deleteTli(t.id);if(!(db.tlis||[]).some(x=>x.id===t.id)){d.__dirty=null;d.close();toast('Session deleted');}};
 wirePerson(d,'v663TLead',{changed:()=>refresh()});
 const plain=(sel,get)=>{const input=$i(sel);combo715(input,$i(sel+'List'),get,v=>`<span class="v715-who"><b>${H(v)}</b>${sel==='v663TCity'&&region716(v)?`<small>${H(region716(v))}</small>`:''}</span>`,v=>{input.value=v;d.__onInput(input);});};
 const used=[...new Set([...(db.tlis||[]),...(db.contests||[])].map(x=>String(x.venue||'').trim()).filter(v=>v&&!/^(tba|online)$/i.test(v)))];
 plain('v663TVenue',q=>{const n=/^tba$/i.test(q.trim())?'':norm715(q);return used.filter(v=>norm715(v)!==n&&norm715(v).includes(n)).slice(0,8);});
 plain('v663TCity',q=>tliCityMatches(q,[...(db.clubs||[]),...(db.tlis||[])].map(x=>x.city)).map(x=>x.city).filter(c=>c!==q));
 renderAttendance(d);
 openDlg(d);
 refresh();armDirty(d);refresh();
}
function attRound(d){
 const round=d.__fixedRound||val('v663TRound');
 return round==='tli1'||round==='tli2'?round:'';
}
/* nicknames and Chinese names, so the officer search finds people the way they are known */
function aliases716(){
 const m=new Map();
 for(const p of people715()){const text=[p.name,...p.nicks,p.zh].join(' ');if(p.mid)m.set('i:'+norm715(p.mid),text);m.set('n:'+norm715(p.name),text);}
 return m;
}
function renderAttendance(d){
 const list=$i('v663AttList');if(!list)return;
 const u=user(),round=attRound(d),field=round||'tli1';
 let areas=areasOf(val('v663TAreas'));if(u.role==='area-director')areas=areas.filter(a=>a===u.area);
 const people=areas.length?officerPeople(areas,field):[];
 const supplementary=val('v663TType')==='Supplementary TLI';
 d.__people=round?people:[];d.__all=people;d.__round=round;
 for(const p of people){
  if(!round)break;
  const k=p.key+'|'+round;
  const value=supplementary?(d.__sessionAttendance[k]??null):p.value;
  if(!d.__att0.has(k))d.__att0.set(k,value);
  if(!d.__att.has(k))d.__att.set(k,value);
  d.__recs.set(k,p.recs);
 }
 const bar=d.querySelector('.v716-bar'),bulk=d.querySelector('.v663-att-bulk');
 bar.hidden=bulk.hidden=!areas.length||!round;
 if(!areas.length){list.innerHTML='<div class="v663-empty">Pick the Areas covered on the Details tab to list their clubs and officers.</div>';countAttendance(d);return;}
 const noZero=v=>String(v||'').replace(/^0+/,'');
 const clubs=new Map();
 for(const c of (db.clubs||[]))if(areas.includes(String(c.area||'').toUpperCase()))clubs.set(noZero(c.number),{no:noZero(c.number),area:c.area,name:c.name,people:[]});
 for(const p of people){const no=noZero(p.clubNumber);if(!clubs.has(no))clubs.set(no,{no,area:p.area,name:p.club||'Club',people:[]});clubs.get(no).people.push(p);}
 const q=norm715(val('v663AttSearch')),alias=q?aliases716():null;
 const hit=p=>!q||norm715([p.name,p.roles.join(' '),...p.recs.map(o=>alias.get('i:'+norm715(o.memberId))||''),alias.get('n:'+norm715(p.name))||''].join(' ')).includes(q);
 d.__clubs=[...clubs.values()].sort((a,b)=>String(a.area).localeCompare(String(b.area))||String(a.name).localeCompare(String(b.name)));
 const groups=d.__clubs.map(g=>{
  const named=norm715(g.name).includes(q);
  const rows=g.people.filter(p=>named||hit(p)).sort((a,b)=>(a.past-b.past)||a.name.localeCompare(b.name));
  const extra=d.__extra.map((x,i)=>[x,i]).filter(([x])=>noZero(x.clubNumber)===g.no&&(!q||named||norm715(x.name).includes(q)));
  return {g,rows,extra,show:!q||named||rows.length||extra.length};
 }).filter(x=>x.show);
 const openAll=!!q||d.__clubs.length<=2;
 list.innerHTML=(round?'':'<div class="v663-empty">This session is not counted toward TLI 1 or 2, so no attendance is recorded.</div>')+
  (round?groups.map(({g,rows,extra})=>{
  const open=openAll||d.__open.has(g.no),id='v716c'+g.no;
  return `<div class="v716-club" data-club="${H(g.no)}"><div class="v716-head"><button type="button" class="v716-toggle" aria-expanded="${open}" aria-controls="${id}"><span class="v716-name">${H(g.name)}</span><small></small><em></em></button>${g.people.length?'<button type="button" class="v716-all">Mark all</button>':''}</div>
   <div class="v716-body" id="${id}"${open?'':' hidden'}>${rows.map(p=>`<button type="button" class="v716-tick" role="checkbox" data-key="${H(p.key+'|'+round)}"><i aria-hidden="true"></i><span class="v715-who"><b>${H(p.name)}</b><small>${H(p.roles.join(', ')||'Officer')}${p.past?' · Past Exco':''}</small></span><span class="v716-state"></span></button>`).join('')||(q?'':'<p class="v715-hint">No officers listed for this club.</p>')}
   ${extra.map(([x,i])=>`<div class="v716-extra"><span class="v715-who"><b>${H(x.name)}</b><small>Attended · not in the officer list${x.link?' · member':''}</small></span><button type="button" class="v716-drop" data-i="${i}" aria-label="Remove ${H(x.name)}">×</button></div>`).join('')}
   <div class="v715-person v716-add"><input type="text" class="v663-nosnap v716-addname" id="v716add${H(g.no)}" data-club="${H(g.no)}" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="v716add${H(g.no)}List" aria-label="Add someone from ${H(g.name)} who is not in the officer list" placeholder="Add someone not in the officer list"><div class="v715-list" id="v716add${H(g.no)}List" role="listbox" aria-label="Member suggestions" hidden></div></div>
   </div></div>`;}).join('')||'<div class="v663-empty">No officer or club matches that search.</div>':'');
 const all=people715();
 list.querySelectorAll('.v716-addname').forEach(input=>{
  const add=(name,link)=>{name=String(name||'').trim();if(!name)return;const club=input.dataset.club;
   if(!d.__extra.some(x=>x.clubNumber===club&&norm715(x.name)===norm715(name)))d.__extra.push(link?{name,clubNumber:club,link}:{name,clubNumber:club});
   d.__open.add(club);renderAttendance(d);d.__refresh();$i('v716add'+club)?.focus();};
  const items=q2=>{const typed=q2.trim();if(!typed)return [];return [...search715(all,typed).slice(0,6),{name:typed,typed:true}];};
  combo715(input,$i(input.id+'List'),items,p=>p.typed?`<span class="v715-who"><b>Add “${H(p.name)}” as typed</b></span>`:`<span class="v715-av" aria-hidden="true">${H(initials715(p.name))}</span><span class="v715-who"><b>${H(p.name)}</b><small>${H(where715(p))}</small></span>`,p=>add(p.name,p.typed?null:{id:p.id,name:p.name}));
  input.addEventListener('input',e=>e.stopPropagation());
 });
 countAttendance(d);
}
/* ticks, club counts, club status and the summary, without redrawing the list */
function countAttendance(d){
 const round=d.__round,supplementary=val('v663TType')==='Supplementary TLI';
 let marked=0,reach=0;
 for(const g of d.__clubs||[]){
  const club=document.querySelector(`#v663AttList .v716-club[data-club="${g.no}"]`);
  const current=g.people.filter(p=>!p.past);
  const count=field=>current.filter(p=>{
   const mine=field===round?d.__att.get(p.key+'|'+field)===true:false;
   /* a main session writes the officer record itself, so its own tick replaces the stored value */
   const stored=!(field===round&&!supplementary)&&p.recs.some(o=>o[field]===true);
   const key=p.key+'|'+field;
   return mine||stored||(db.tlis||[]).some(t=>t.id!==d.__sid&&supplementaryTliRound(t)===field&&t.status!=='Cancelled'&&t.officerAttendance?.[key]===true);
  }).length;
  const t1=count('tli1'),t2=count('tli2');
  const present=g.people.filter(p=>d.__att.get(p.key+'|'+round)===true).length;
  marked+=present;if(round&&(round==='tli1'?t1:t2)>=TLI_NEED)reach++;
  if(!club)continue;
  const [label,tone]=t1>=TLI_NEED&&t2>=TLI_NEED?['Earned','green']:t1>=3&&t2>=3?['Almost there','gold']:['Too far','grey'];
  club.querySelector('.v716-toggle small').textContent=`Area ${g.area} · ${present} of ${g.people.length} present · TLI 1: ${t1} · TLI 2: ${t2}`;
  const em=club.querySelector('.v716-toggle em');em.textContent=label;em.className='t-'+tone;
  const all=club.querySelector('.v716-all');if(all)all.textContent=g.people.length&&present===g.people.length?'Clear all':'Mark all';
 }
 document.querySelectorAll('#v663AttList .v716-tick').forEach(b=>{const v=d.__att.get(b.dataset.key);b.setAttribute('aria-checked',String(v===true));b.querySelector('.v716-state').textContent=v===false?"Didn't attend":'';});
 const el=$i('v716Summary');if(el)el.textContent=round?`${marked} officer${marked===1?'':'s'} marked · ${reach} club${reach===1?'':'s'} reach${reach===1?'es':''} ${TLI_NEED} for ${ROUND_LABEL[round]}`:'';
 const tab=d.querySelector('.v663-tabs [data-tab="attendance"]');if(tab)tab.textContent=round&&d.__people?.length?`Officer attendance · ${marked}/${d.__people.length}`:'Officer attendance';
}
function saveTli(d,t){
 const name=val('v663TName').trim();
 if(!name)return invalid(d,'details','v663TName','Add a session name.');
 db.tlis=db.tlis||[];
 let id=t?.id||uid();
 const draft={id,name,type:val('v663TType'),status:segVal(d,'status')||'Planned',date:val('v663TDate'),start:val('v663TStart'),end:val('v663TEnd'),timezone:val('v663TZone'),mode:val('v663TMode'),city:val('v663TCity').trim(),venue:val('v663TVenue').trim(),areas:val('v663TAreas').trim(),lead:val('v663TLead').trim(),notes:val('v663TNotes'),registered:num(val('v663TReg')),attendance:num(val('v663TAtt')),clubs:num(val('v663TClubs')),officers:num(val('v663TOff'))};
 const island=region716(draft.city);if(island&&draft.city!==(t?.city||''))draft.island=island;
 if($i('v663TRound'))draft.round=val('v663TRound');
 if(draft.end&&!draft.start)return invalid(d,'details','v663TStart','Add a start time, or clear the end time.');
 if(draft.end&&draft.start&&draft.end<=draft.start)return invalid(d,'details','v663TEnd','The end time must be after the start time.');
 const supplementary=draft.type==='Supplementary TLI';
 if(t&&t.type!==draft.type&&d.__extraSnap().replace('+extra',''))return invalid(d,'details','v663TName','Save the session type before editing attendance.');
 const selectedRound=attRound(d);
 const officerAttendance={...d.__sessionAttendance};
 let changed=0;
 for(const [k,v] of d.__att){
  if(d.__att0.get(k)===v||!k.endsWith('|'+selectedRound)||!d.__people.some(p=>p.key+'|'+selectedRound===k))continue;
  if(supplementary){
   if(v==null)delete officerAttendance[k];else officerAttendance[k]=v;
  }else{
   for(const o of d.__recs.get(k)||[])o[selectedRound]=v;
  }
  changed++;
 }
 if(supplementary&&changed){
  draft.officerAttendance=officerAttendance;
  const count=values=>Object.entries(values).filter(([key,value])=>value===true&&key.endsWith('|'+selectedRound)).length;
  if(draft.officers===count(d.__sessionAttendance))draft.officers=count(officerAttendance);
 }
 const fr=fixedRound(draft);
 if(fr&&changed)draft.officers=officerPeople(areasOf(draft.areas),fr).filter(p=>p.value===true).length;
 if(!t){const slot=tliSemanticSlot(draft);const same=slot?db.tlis.find(x=>tliSemanticSlot(x)===slot):null;if(same)id=same.id;}
 const idx=db.tlis.findIndex(x=>x.id===id),existing=idx>=0?db.tlis[idx]:{};
 const item={...existing,...draft,id};
 {const l=readLink715('v663TLead');if(l&&l.name===item.lead)item.leadLink=l;else delete item.leadLink;}
 if(d.__extra.length)item.extraAttendees=d.__extra;else delete item.extraAttendees;
 if(idx>=0)db.tlis[idx]=item;else db.tlis.push(item);
 try{reconcileTliDatabaseV252();}catch(_){}
 try{updateOfficerCounts();}catch(_){}
 d.__dirty=null;d.close();saveData();try{render();}catch(_){}
 toast(changed?`Saved · ${changed} officer${changed===1?'':'s'} updated`:'Session saved');
}

