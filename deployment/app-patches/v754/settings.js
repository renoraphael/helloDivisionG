/* v754 Settings: one screen of cards, to the owner-approved mockup. Desktop shows the cards in two columns with no
   side menu; a phone shows the list of sections first and opens one at a time. Every setting keeps its saved key and
   the function that did the work before. The website's sync, sign-out, officer-access and privacy controls stay
   where the cloud code puts them; the cards press those same buttons and repeat what they say.
   Display preferences kept on this device only: hdgRecentBackups (the backups made here). */
(function(){
'use strict';
if(window.hdSettingsDraw)return;
const $=id=>document.getElementById(id);
const H=v=>String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]));
const ICON={
 user:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3"/><path d="M6.5 18.5c1.2-2 3.200-3 5.5-3s4.3 1 5.5 3"/>',
 palette:'<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.200-.5-1.3.3-2.3 1.700-2.3H18a3 3 0 0 0 3-3c0-5.800-4-10.500-9-10.500z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10.5" cy="7.5" r="1"/><circle cx="15" cy="8" r="1"/>',
 db:'<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.700 3.100 3 7 3s7-1.3 7-3V6M5 12c0 1.700 3.100 3 7 3s7-1.3 7-3"/>',
 moves:'<path d="M7 4 3 8l4 4M3 8h13M17 12l4 4-4 4M21 16H8"/>',
 shield:'<path d="M12 3 5 6v5c0 4.500 3 8.300 7 10 4-1.700 7-5.500 7-10V6z"/><rect x="9" y="11" width="6" height="4" rx="1"/><path d="M10 11V9.500a2 2 0 0 1 4 0V11"/>',
 alert:'<path d="M12 4 2.500 20h19zM12 10v4M12 17v.01"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.5 2.300c-.7.3-1 .8-1 1.700M12 17v.01"/>',
 cloud:'<path d="M7 18h10.500a3.500 3.500 0 0 0 .5-6.950A5.500 5.500 0 0 0 7.400 9.600 4.200 4.200 0 0 0 7 18z"/><path d="m9.500 13 2 2 3.500-3.500"/>',
 refresh:'<path d="M20 11a8 8 0 0 0-14.500-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14.500 4L20 15M20 20v-5h-5"/>',
 out:'<path d="M10 4H6.500A1.500 1.500 0 0 0 5 5.500v13A1.500 1.500 0 0 0 6.500 20H10M15 8l4 4-4 4M19 12H9"/>',
 lock:'<rect x="5" y="10.500" width="14" height="9.500" rx="2"/><path d="M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>',
 edit:'<path d="M4 20h4L19 9l-4-4L4 16zM13.500 6.500l4 4"/>',
 check:'<path d="M12 3 5 6v5c0 4.500 3 8.300 7 10 4-1.700 7-5.500 7-10V6z"/><path d="m9 11.500 2 2 4-4"/>',
 table:'<rect x="3.500" y="4" width="17" height="16" rx="2"/><path d="M3.500 10h17M9.500 10v10"/>',
 cols:'<rect x="3.500" y="4" width="17" height="16" rx="2"/><path d="M9.200 4v16M14.800 4v16"/>',
 down:'<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
 sheet:'<path d="M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5M12.500 12v4"/>',
 up:'<path d="M12 20V9M7 13l5-5 5 5M5 4h14"/>',
 fileIn:'<path d="M14 3v4h4M14 3H7v7M14 3l4 4v14H7v-4M3 14h9M9 11l3 3-3 3"/>',
 history:'<path d="M4 12a8 8 0 1 0 2.500-5.800L4 8.500M4 4v4.500h4.500M12 8v4.500l3 2"/>',
 approve:'<circle cx="9" cy="8" r="3.500"/><path d="M3 20c0-3.500 2.700-6 6-6 1.300 0 2.500.4 3.400 1M15 17l2 2 4-4"/>',
 revoke:'<circle cx="9" cy="8" r="3.500"/><path d="M3 20c0-3.500 2.700-6 6-6 1.300 0 2.500.4 3.400 1M15 14l6 6M21 14l-6 6"/>',
 trash:'<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
 search:'<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>',
 chev:'<path d="m9 6 6 6-6 6"/>',
 back:'<path d="M19 12H5M11 6l-6 6 6 6"/>',
 device:'<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M2 20h20"/>',
 stack:'<path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5"/>',
 people:'<circle cx="9" cy="8" r="3.200"/><path d="M3 20c0-3.300 2.700-6 6-6s6 2.700 6 6M16 5.500a3 3 0 0 1 0 6M18 14.500c2 .7 3 2.300 3 5.500"/>',
 badge:'<rect x="4" y="5" width="16" height="15" rx="2"/><circle cx="12" cy="11" r="2.500"/><path d="M8 17c.8-1.700 2.200-2.500 4-2.500s3.200.8 4 2.500M10 3h4"/>',
 mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
 cal:'<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M9 3v4M15 3v4M8 14h3M13 17h3"/>',
 lang:'<path d="M4 6h9M8.500 4v2M6 6c.5 4 3 7 6.500 8.500M11 6c-.5 4-3.500 7-7.500 8.500M13 20l4-9 4 9M14.500 17h5"/>'
};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
const ico=(act,icon,label,cls='')=>`<button type="button" class="ds-btn ds-m ds-ico ${cls}" data-act="${act}" aria-label="${H(label)}">${svg(icon)}</button>`;
const btn=(act,icon,label,cls='')=>`<button type="button" class="ds-btn ds-m ${cls}" data-act="${act}">${svg(icon)}<span>${H(label)}</span></button>`;
const seg=(set,label,choices)=>`<div class="ds-seg" role="group" aria-label="${H(label)}" data-seg="${set}">${choices.map(([v,t])=>`<button type="button" data-v="${v}" aria-pressed="false">${H(t)}</button>`).join('')}</div>`;
const row=(title,hint,control,attrs='')=>`<div class="st-row" data-row ${attrs}><div class="st-txt"><b>${title}</b>${hint===null?'':`<small>${hint}</small>`}</div><div class="st-ctl">${control}</div></div>`;

const THEMES=[['classic','Division G blue',['#00317C','#063B78','#76AFFF']],['ti','Loyal Blue',['#00354F','#004165','#A9B2B1']],
 ['maroon','True Maroon',['#431319','#772432','#F2DF74']],['navy','Deep navy',['#0B1828','#14263D','#3D8BBD']]];
const TABLES=[['clubs','Clubs'],['memberships','Memberships'],['exco','Exco'],['areas','Areas'],['tlis','TLI'],['contests','Contests'],
 ['prospects','Potential Clubs'],['reports','AD Visit Reports'],['leadershipTeams','Leadership Teams'],['specialMeetings','Community / Special Meetings'],
 ['agendaRecords','Agenda Records'],['district87Clubs','District 87 Directory'],['district87Profiles','District 87 Club Profiles']];
const ABOUT=[
 ['stack','One shared set of data',['Every page reads from one shared set of data.','Imports and edits update it once; every page follows. Totals are worked out, not stored twice.']],
 ['device','Where it is saved',['Your data is saved in this browser, with a safety copy.','On the website, changes are also shared with the other approved leaders.','Only small preferences are kept anywhere else.']],
 ['people','Members list from Toastmasters',['Use the Members list CSV from Toastmasters.','Each club’s starting count stays at its 1 July number.','Names show in the directory, never on slides.']],
 ['badge','Officers list from Toastmasters',['Use the Officers list CSV from Toastmasters.','It has no training status, so officers show “Unknown” until you set it.']],
 ['mail','Visit report emails',['Choose the visit emails you saved from Toastmasters.','Club, Area and visit date are read and matched for you.','Files are read on this computer and never uploaded.']],
 ['cal','Dashboard dates',['Older dashboard data never replaces newer data.']],
 ['lang','Names and nicknames',['Chinese names and nicknames belong to the person, in every club.','The Toastmasters name is never changed.']],
 ['sheet','Spreadsheet, CSV and full backup',['Official Toastmasters CSVs are the best source for members and officers.','The spreadsheet export lets you edit most other data in Excel: clubs, members, officers, training, contests and events.','The full backup also keeps agendas and meeting images.','Built into the app: the Pathways list, timing rules, templates and brand assets.']]
];
const CARDS={
 account:['user','Account & sync','Website only'],
 look:['palette','Appearance','Only on this device'],
 db:['db','Database',''],
 moves:['moves','Backups & moving data','Files may contain members’ contact details'],
 leader:['shield','Leader access','Maintainers only · who can open the leader app'],
 reset:['alert','Reset','Offline app only · each asks first'],
 about:['help','About your data','Short answers; click one to open it']
};
const card=(k,body,extra='')=>`<section class="st-card" data-card="${k}" aria-labelledby="st-h-${k}">
 <header class="st-h"><span class="st-ic" aria-hidden="true">${svg(CARDS[k][0])}</span><div><h2 id="st-h-${k}">${H(CARDS[k][1])}</h2><p>${H(CARDS[k][2])}</p></div>${extra}</header>${body}</section>`;

/* ---------- facts ---------- */
const settings=()=>window.ensureDatabasePreferencesV316?window.ensureDatabasePreferencesV316():(db.settings=db.settings||{});
const web=()=>!!$('hdg-cloud-bar');
const maintainer=()=>{const a=$('hdg-admin');return web()&&!!a&&!a.hidden;};
function account(){
 try{for(let i=0;i<sessionStorage.length;i++){const k=sessionStorage.key(i);if(k&&k.indexOf('hdg.cloud.session.v1')===0){const s=JSON.parse(sessionStorage.getItem(k)||'null');if(s&&s.user)return s.user;}}}catch(_){}
 return null;
}
function sync(){
 const status=$('hdg-cloud-status'),bar=$('hdg-cloud-bar');
 const text=(status?.textContent||'').trim(),kind=bar?.dataset.kind||'ok';
 const done=/^Synced(?:\s*·\s*revision\s*(\d+))?/i.exec(text);
 if(done)return {tone:'good',title:'Synced'+(done[1]?' · revision '+done[1]:''),hint:'Every change is saved on this device first, then shared.',pill:'Synced'};
 if(kind==='conflict')return {tone:'bad',title:'Needs your attention',hint:text,pill:'Not synced'};
 if(kind==='offline')return {tone:'soon',title:'Not synced yet',hint:text,pill:'Not synced'};
 if(kind==='auth')return {tone:'bad',title:'Sign in again',hint:text,pill:'Signed out'};
 return {tone:'plain',title:text&&!/^Connecting/i.test(text)?text:'Connecting',hint:'Checking the shared version',pill:'Connecting'};
}
const dayMonth=v=>{const d=new Date(v);return isNaN(d)?'':d.toLocaleDateString('en-GB',{day:'numeric',month:'short'});};
function lastBackup(){
 const at=db.database?.meta?.lastFullBackupAt,every=Number(settings().databaseBackupReminderDays)||0;
 const age=at&&!isNaN(Date.parse(at))?Math.max(0,Math.floor((Date.now()-Date.parse(at))/86400000)):null;
 return {text:age===null?'never':age===0?'today':age===1?'1 day ago':age+' days ago',tone:!every?'plain':age===null||age>=every?'soon':'good'};
}
const DATASET={memberships:'members list',exco:'officers list',clubs:'dashboard import',reports:'visit report',database:'full import',tlis:'training'};
function newest(){
 let best=null;
 for(const s of db.database?.sources||[]){const at=Date.parse(s.recordedAt||s.date||'');if(at&&(!best||at>best.at))best={at,label:DATASET[s.dataset]||String(s.type||s.label||'update')};}
 return best;
}
const size=b=>b>=1e9?(b/1e9).toFixed(1)+' GB':b>=1e6?(b/1e6).toFixed(b>=1e7?0:1)+' MB':Math.max(1,Math.round(b/1e3))+' KB';

/* ---------- backups made on this device ---------- */
const KEEP='hdgRecentBackups';
const backups=()=>{try{const v=JSON.parse(localStorage.getItem(KEEP)||'[]');return Array.isArray(v)?v.filter(x=>x&&x.at).slice(0,5):[];}catch(_){return [];}};
if(typeof window.exportPortableData==='function'){
 const make=window.exportPortableData;
 window.exportPortableData=async function(){
  const r=await make.apply(this,arguments);
  if(r){try{localStorage.setItem(KEEP,JSON.stringify([{at:new Date().toISOString(),bytes:r.bytes||0}].concat(backups()).slice(0,5)));}catch(_){}draw();}
  return r;
 };
}

/* ---------- the screen ---------- */
let open='',query='',allBackups=false,usage=null,built=false,seen=false,officerNote='';
const root=()=>$('stRoot');
const meter=()=>`<div class="st-row" data-row data-k="storage device space"><div class="st-txt"><b>Saved on this device</b><div class="st-meter" data-st="meter"><i></i></div><small data-st="usage">Measuring…</small></div><div class="st-ctl"><button type="button" class="ds-btn ds-s ds-ico" aria-label="Your division data with a safety copy, and small preferences">${svg('info')}</button></div></div>`;

function build(){
 const r=root();if(!r||built)return;built=true;
 const account=card('account',`<div class="st-sync" data-row data-k="sync revision cloud"><span class="st-syncic">${svg('cloud')}</span><div class="st-txt"><b data-st="syncTitle"></b><small data-st="syncHint"></small></div>${ico('sync','refresh','Sync now')}</div>
  <div class="st-conflict" data-st="conflict" hidden><p data-st="conflictText"></p><div class="st-acts">${btn('download-local','down','Download my edits')}${btn('use-shared','refresh','Load shared version')}</div></div>
  ${row('<span data-st="who"></span>','<span data-st="whoRole"></span>',btn('signout','out','Sign out'),'data-k="sign out account email"')}
  <div data-st="meterWeb">${meter()}</div>
  <div data-st="privacy">${row('Privacy and your data','See what is kept about you, or ask for a correction',ico('privacy','lock','Open privacy and your data'),'data-k="privacy export delete"')}<p class="st-note" data-st="privacyNote" role="status"></p></div>`);
 const look=card('look',`<div class="st-block" data-row data-k="colour color theme blue maroon navy dark"><p class="st-label">Colour theme</p><div class="st-themes" role="radiogroup" aria-label="Colour theme">${THEMES.filter(t=>!window.HDG_THEMES_ALLOWED||window.HDG_THEMES_ALLOWED.includes(t[0])).map(([v,name,c])=>`<label class="st-theme"><input type="radio" name="v622Theme" value="${v}"><span class="st-pv" aria-hidden="true"><i style="background:${c[0]}"></i><i style="background:${c[1]};border-left-color:${c[2]}"></i></span>${name}</label>`).join('')}</div></div>
  ${row('Area Director home','Start view on this device when an Area Director’s home is shown',seg('home','Area Director home',[['simple','Simplified'],['full','Full']]),'data-k="area director simplified full view"')}
  <div data-st="preview" hidden>${row('Preview dashboard as…','Only in this offline file, for testing',`<select data-st="previewAs" aria-label="Preview dashboard as"></select>`,'data-k="beta testing preview user"')}</div>`);
 const database=card('db',`${row('Backup reminder',null,seg('databaseBackupReminderDays','Backup reminder',[['0','Off'],['7','7 days'],['14','14'],['30','30']]))}
  ${row('Database Explorer opens on',null,`<select data-set="databaseExplorerDefault" aria-label="Database Explorer opens on">${TABLES.map(([v,t])=>`<option value="${v}">${H(t)}</option>`).join('')}</select>`,'data-k="table default"')}
  ${row('Show “saved” confirmations','Warnings and failed saves always show',`<button type="button" class="st-switch" role="switch" aria-checked="false" data-act="notices" aria-label="Show saved confirmations"></button>`,'data-k="messages notices"')}
  ${row('Table column widths','Back to the default on every table',btn('columns','cols','Reset'),'data-k="columns width"')}
  <div data-st="meterOffline"></div>
  <div class="st-acts" data-row data-k="check verify integrity open data imports">${btn('check','check','Check database','ds-pri')}${btn('data','table','Open Data')}</div>`,
  ico('division','edit','Edit district, division and director'));
 const moves=card('moves',`${row('Full backup','Everything, with agendas and meeting images · JSON',ico('backup','down','Download full backup'),'data-k="download json"')}
  ${row('Spreadsheet export','Clubs, members, officers, training, contests · Excel',ico('workbook','sheet','Download spreadsheet export'),'data-k="xlsx excel data pack"')}
  ${row('Move to another copy of the app','Export here, import there',ico('backup','up','Export all app data')+ico('import','fileIn','Import full app data (asks first)')+'<input type="file" accept=".json" data-st="file" hidden>','data-k="portable import restore"')}
  ${row('Recent backups','<span data-st="recent"></span>',`<button type="button" class="ds-btn ds-s ds-ico" data-act="history" aria-expanded="false" aria-label="Show all">${svg('history')}</button>`,'data-k="history"')}
  <ul class="st-list" data-st="recentAll" hidden></ul>`);
 const leader=card('leader',`<form class="st-officer" data-row data-k="officer approve revoke access email" novalidate><input type="email" data-st="email" placeholder="officer@example.com" aria-label="Officer email" autocomplete="off">${btn('approve','approve','Approve','ds-pri')}${ico('revoke','revoke','Revoke access','ds-danger')}</form><p class="st-note" data-st="officerResult" role="status"></p>`);
 const reset=card('reset',`${row('Load sample data','Replaces your data with the starter data',btn('sample','refresh','Load'))}
  ${row('Erase all data on this device','Make a full backup first',btn('erase','trash','Erase','ds-danger'))}`);
 const about=card('about',`<div class="st-faq">${ABOUT.map(([icon,q,lines])=>`<details data-row><summary>${svg(icon)}<span>${H(q)}</span>${svg('chev')}</summary><ul>${lines.map(x=>`<li>${H(x)}</li>`).join('')}</ul></details>`).join('')}</div>`);
 r.innerHTML=`<label class="st-srch st-find">${svg('search')}<input type="search" data-st="find" placeholder="Search settings" aria-label="Search settings" autocomplete="off"></label>
  <p class="st-sum"></p>
  <nav class="st-nav" aria-label="Settings sections"></nav>
  <div class="st-back">${btn('back','back','Settings','ds-quiet')}</div>
  <div class="st-grid">${account}${look}${database}${moves}${leader}${reset}${about}</div>
  <p class="st-empty" hidden>No setting matches that.</p>`;
 r.addEventListener('click',onClick);
 r.addEventListener('change',onChange);
 r.addEventListener('input',e=>{if(e.target.dataset.st==='find')search(e.target.value);});
 r.addEventListener('submit',e=>{e.preventDefault();officer(true);});
 watchCloud();
 measure();
}
const part=n=>root()?.querySelector(`[data-st="${n}"]`);
const text=(n,v)=>{const e=part(n);if(e&&e.textContent!==v)e.textContent=v;};
const press=(set,value)=>root().querySelectorAll(`[data-seg="${set}"]>button`).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===value)));
const cardEl=k=>root().querySelector(`.st-card[data-card="${k}"]`);

function refresh(){
 if(!built)return;
 const r=root(),s=settings(),online=web(),state=online?sync():null,user=online?account():null,me=activeDashboardUser();
 cardEl('account').dataset.off=online?'':'1';
 cardEl('leader').dataset.off=maintainer()?'':'1';
 cardEl('reset').dataset.off=online?'1':'';
 /* storage meter: with the account on the website, with the database in the offline file */
 const slot=part(online?'meterWeb':'meterOffline');
 if(!slot.firstElementChild){const m=r.querySelector('[data-st="meter"]').closest('[data-row]');slot.appendChild(m);}
 if(online){
  text('syncTitle',state.title);text('syncHint',state.hint);r.querySelector('.st-sync').dataset.tone=state.tone;
  text('who','Signed in as '+(me.name||'leader'));text('whoRole',[me.label,user?.email].filter(Boolean).join(' · '));
  const conflict=$('hdg-conflict');part('conflict').hidden=!conflict||conflict.hidden;text('conflictText',conflict?.querySelector('p')?.textContent||'');
  const privacy=$('hdg-privacy-settings');part('privacy').hidden=!privacy;text('privacyNote',privacy?.querySelector('[role=status]')?.textContent||'');
  text('officerResult',$('hdg-officer-result')?.textContent||officerNote);
 }
 r.querySelectorAll('input[name="v622Theme"]').forEach(i=>{i.checked=i.value===(['ti','maroon','navy'].find(t=>document.documentElement.classList.contains('theme-'+t))||'classic');});
 const modes=[db.ui?.emyViewMode,db.ui?.evansViewMode].map(v=>v==='full'?'full':'simple');
 press('home',modes[0]===modes[1]?modes[0]:'');
 part('preview').hidden=!window.hdBeta;
 if(window.hdBeta){
  const list=Object.values(dashboardUserCatalog()).map(u=>`<option value="${H(u.id)}">${H(u.role==='member'?u.name+' (member view)':u.name+' · '+u.label)}</option>`).join('');
  const sel=part('previewAs');if(sel.dataset.list!==list){sel.dataset.list=list;sel.innerHTML=list;}sel.value=me.id;
 }
 cardEl('db').querySelector('.st-h p').textContent=[s.district&&'District '+s.district,s.divisionCode&&'Division '+s.divisionCode,s.divisionDirector||'Director not set'].filter(Boolean).join(' · ');
 press('databaseBackupReminderDays',String(s.databaseBackupReminderDays??14));
 const table=r.querySelector('[data-set="databaseExplorerDefault"]');if(document.activeElement!==table)table.value=s.databaseExplorerDefault||'clubs';
 r.querySelector('[data-act="notices"]').setAttribute('aria-checked',String(s.databaseShowSuccessNotices!==false));
 const made=backups(),known=db.database?.meta?.lastFullBackupAt;
 const line=x=>dayMonth(x.at)+' · full backup'+(x.bytes?' · '+size(x.bytes):'');
 text('recent',made.length?line(made[0]):known?dayMonth(known)+' · full backup':'None yet');
 const all=part('recentAll'),more=r.querySelector('[data-act="history"]');
 more.hidden=made.length<2;all.hidden=!allBackups||made.length<2;more.setAttribute('aria-expanded',String(!all.hidden));
 all.innerHTML=made.map(x=>`<li>${H(line(x))}</li>`).join('');
 if(usage){
  const pct=usage.quota?Math.max(1,Math.min(100,usage.used/usage.quota*100)):0;
  part('meter').hidden=!pct;part('meter').firstElementChild.style.width=pct+'%';
  text('usage',size(usage.used)+' used'+(usage.quota?' · '+size(Math.max(0,usage.quota-usage.used))+' still free':''));
 }
 summary(online,state,me);
 top(state);
 filter();
}
function summary(online,state,me){
 const back=lastBackup(),data=newest(),bits=[];
 if(online){
  bits.push(`<span>${svg('user')}<span class="st-mut">signed in as</span> <b>${H(me.name||'leader')}</b> <span class="st-mut">· ${H(me.label||'')}</span></span>`);
  bits.push(`<span>${svg('cloud')}<b>${H(state.title)}</b></span>`);
 }
 bits.push(`<span><i class="st-dot t-${back.tone}"></i><span class="st-mut">last backup</span> <b>${back.text}</b></span>`);
 if(data)bits.push(`<span>${svg('db')}<span class="st-mut">newest data</span> <b>${H(dayMonth(data.at))}</b> <span class="st-mut">${H(data.label)}</span></span>`);
 const sum=root().querySelector('.st-sum'),html=bits.join('');if(sum.innerHTML!==html)sum.innerHTML=html;
}

/* search, and the phone's list of sections */
function search(value){
 query=value;
 document.querySelectorAll('[data-st="find"]').forEach(i=>{if(i.value!==value)i.value=value;});
 filter();
}
function filter(){
 const r=root(),q=query.trim().toLowerCase(),nav=[];let shown=0;
 if(open&&cardEl(open).dataset.off==='1')open='';
 r.querySelectorAll('.st-card').forEach(c=>{
  const whole=!q||c.querySelector('.st-h').textContent.toLowerCase().includes(q);
  let hits=0;
  c.querySelectorAll('[data-row]').forEach(x=>{const hit=whole||(x.textContent+' '+(x.dataset.k||'')).toLowerCase().includes(q);x.classList.toggle('st-miss',!hit);const off=x.closest('[hidden]');if(hit&&(!off||off===c))hits++;});
  const on=c.dataset.off!=='1'&&(whole||hits>0);
  c.hidden=!on;c.classList.toggle('st-open',c.dataset.card===open);if(on)shown++;
  if(c.dataset.off!=='1'){const k=c.dataset.card;nav.push(`<button type="button" data-open="${k}" data-card="${k}"><span class="st-ic" aria-hidden="true">${svg(CARDS[k][0])}</span><span>${H(CARDS[k][1])}</span>${svg('chev')}</button>`);}
 });
 const list=r.querySelector('.st-nav'),html=nav.join('');if(list.innerHTML!==html)list.innerHTML=html;
 r.dataset.open=open;r.classList.toggle('st-searching',!!q);
 r.querySelector('.st-empty').hidden=shown>0;
}
function top(state){
 const box=$('stTop');if(!box)return;
 const pill=box.querySelector('.st-pill'),out=box.querySelector('[data-act="signout"]');
 pill.hidden=out.hidden=!state;
 if(state){pill.dataset.tone=state.tone;pill.querySelector('span').textContent=state.pill;}
}
function topbar(){
 let box=$('stTop');
 if(box)return box;
 const bar=$('hdgTop');if(!bar)return null;
 box=document.createElement('div');box.id='stTop';box.className='no-print';box.hidden=true;
 box.innerHTML=`<label class="st-srch">${svg('search')}<input type="search" data-st="find" placeholder="Search settings" aria-label="Search settings" autocomplete="off"></label><span class="st-pill" hidden>${svg('cloud')}<span></span></span>${ico('signout','out','Sign out')}`;
 bar.insertBefore(box,bar.querySelector('.hs-controls'));
 box.addEventListener('click',onClick);
 box.addEventListener('input',e=>{if(e.target.dataset.st==='find')search(e.target.value);});
 return box;
}

/* ---------- doing things ---------- */
const saved=()=>window.showDataSafetyNotice?.('Database settings saved.','good');
function store(key,value){
 const s=settings();if(s[key]===value)return;
 s[key]=value;saveData();saved();refresh();
}
function officer(approve){
 const mine=part('email'),theirs=$('hdg-officer-email');if(!theirs)return;
 if(!mine.value.trim()||!mine.reportValidity()){mine.focus();return;}
 theirs.value=mine.value.trim();
 $(approve?'hdg-approve-officer':'hdg-revoke-officer').click();
}
function editDivision(){
 const s=settings();
 const form=document.createElement('form');form.id='stDivForm';form.autocomplete='off';
 form.innerHTML=`<section><h3 data-ic="pin">Division</h3><div class="hds-g2">
  <div class="hds-f"><label for="stDistrict">District</label><input id="stDistrict" inputmode="numeric" placeholder="87" value="${H(s.district||'')}"></div>
  <div class="hds-f"><label for="stDivision">Division</label><input id="stDivision" maxlength="3" placeholder="G" value="${H(s.divisionCode||'')}"></div>
  <div class="hds-f full"><label for="stDirector">Division Director</label><input id="stDirector" value="${H(s.divisionDirector||'')}"></div></div></section>`;
 form.addEventListener('submit',e=>{
  e.preventDefault();
  const v=id=>form.querySelector('#'+id).value.trim(),x=settings();
  x.district=v('stDistrict');x.divisionCode=v('stDivision').toUpperCase();x.divisionDirector=v('stDirector');
  window.hdSheet.close(true);saveData();saved();refresh();
 });
 window.hdSheet.open({form,eyebrow:'Database',title:'Division details',saveLabel:'Save'});
}
const ACT={
 sync:()=>$('hdg-retry')?.click(),
 signout:()=>$('hdg-signout')?.click(),
 'download-local':()=>$('hdg-download-local')?.click(),
 'use-shared':()=>$('hdg-use-shared')?.click(),
 privacy:()=>$('hdg-privacy-settings')?.querySelector('button')?.click(),
 approve:()=>officer(true),
 revoke:()=>officer(false),
 division:editDivision,
 notices:el=>store('databaseShowSuccessNotices',el.getAttribute('aria-checked')!=='true'),
 columns:()=>resetAllColumnWidths(),
 check:()=>window.runDatabaseIntegrityCheckV316(true),
 data:()=>window.openDataHubV316(),
 backup:()=>window.exportPortableData(),
 workbook:()=>downloadDivisionDataWorkbook(false),
 import:()=>part('file').click(),
 history:()=>{allBackups=!allBackups;refresh();},
 sample:()=>loadSampleData(true),
 erase:()=>openResetConfirmation(),
 back:()=>{open='';filter();window.scrollTo(0,0);}
};
function onClick(e){
 const to=e.target.closest('[data-open]');
 if(to&&to.tagName==='BUTTON'){open=to.dataset.open;filter();window.scrollTo(0,0);return;}
 const choice=e.target.closest('[data-seg]>button');
 if(choice){
  const set=choice.parentElement.dataset.seg,v=choice.dataset.v;
  if(set==='home'){db.ui=db.ui||{};db.ui.emyViewMode=db.ui.evansViewMode=v;persistLocalState();press('home',v);}
  else store(set,Number(v));
  return;
 }
 const el=e.target.closest('[data-act]');if(!el)return;
 e.preventDefault();
 ACT[el.dataset.act]?.(el);
}
async function onChange(e){
 const el=e.target;
 if(el.name==='v622Theme'){window.setColourThemeV622?.(el.value);return;}
 if(el.dataset.set){store(el.dataset.set,el.value);return;}
 if(el.dataset.st==='previewAs'){switchDashboardUser(el.value);return;}
 if(el.dataset.st==='file'){const file=el.files?.[0];el.value='';if(file){await importFullAppDataFile(file);refresh();}}
}

/* ---------- the website's own parts, mirrored ---------- */
let watching=false;
function watchCloud(){
 if(watching)return;
 const bar=$('hdg-cloud-bar');if(!bar)return;
 watching=true;
 new MutationObserver(()=>draw()).observe(bar,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['data-kind','hidden']});
}
function measure(){
 const fallback=()=>{try{usage={used:JSON.stringify(canonicalStoragePayload(db)).length,quota:0};}catch(_){usage=null;}refresh();};
 if(!navigator.storage?.estimate){fallback();return;}
 navigator.storage.estimate().then(e=>{if(e&&e.usage){usage={used:e.usage,quota:e.quota||0};refresh();}else fallback();},fallback);
}

let queued=false;
function paint(){
 queued=false;
 const tab=$('settings');if(!tab)return;
 const on=tab.classList.contains('active')&&!tab.hidden;
 document.body.classList.toggle('st-on',on);
 const box=on?topbar():$('stTop');if(box)box.hidden=!on;
 if(!on){if(seen){seen=false;open='';allBackups=false;search('');}return;}
 build();watchCloud();
 if(!seen){seen=true;measure();}
 refresh();
}
function draw(){if(queued)return;queued=true;Promise.resolve().then(()=>{try{paint();}catch(e){queued=false;console.error('v754',e);}});}
window.hdSettingsDraw=draw;
/* the website's "unsynced edits" pill opens the screen on the given card; false when this role has no Settings */
window.hdSettingsOpen=k=>{
 if(activeDashboardUser().role!=='division-director')return false;
 location.hash='settings';setTimeout(()=>{open=k;draw();window.scrollTo(0,0);},60);return true;
};

function boot(){
 const tab=$('settings');if(!tab)return;
 new MutationObserver(()=>{draw();}).observe(tab,{attributes:true,attributeFilter:['class','hidden'],childList:true});
 draw();
}
window.addEventListener('hashchange',()=>setTimeout(draw,0));
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
