/* v700 (owner request 9 December 2026): Settings holds preferences only, grouped like iOS Settings. The existing
   controls (inputs, selects, the theme card, the Save and Reset-widths buttons) are MOVED into the new groups, so ids
   and handlers keep working. Everything data-related stays on Settings but hidden: it lives in Database & Imports.
   Also: plain-words Names & Aliases count, plain history tags, a Browse records fix, and a top bar that fits. */
(function(){
'use strict';
if(window.__hdgV700)return;window.__hdgV700=true;
const $=id=>document.getElementById(id);
const P={
 theme:'<path d="M12 12V3a9 9 0 0 1 9 9z"/><path d="M12 12h9a9 9 0 0 1-9 9z"/><path d="M12 12v9a9 9 0 0 1-9-9z"/>',
 pin:'<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
 flag:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
 crown:'<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
 bell:'<path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15zM10 21h4"/>',
 msg:'<path d="M4 5h16v11H9l-5 4z"/>',
 table:'<rect x="3.5" y="4" width="17" height="16" rx="3"/><path d="M3.5 10h17M3.5 15h17M9.5 4v16"/>',
 cols:'<path d="M4 7h16M4 17h16M9 4v16M15 4v16"/>',
 save:'<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
 db:'<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>'};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${P[k]}</svg>`;
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let built=false;

function row(icon,tone,label,hint,control){
 const r=document.createElement('div');r.className='v700-row';
 r.innerHTML=`<i class="v700-ic t-${tone}">${svg(icon)}</i><div class="v700-txt"><b>${esc(label)}</b><small>${esc(hint)}</small></div><div class="v700-ctl"></div>`;
 if(control)r.querySelector('.v700-ctl').appendChild(control);
 return r;
}
function group(title,rows){
 const g=document.createElement('section');g.className='v700-group';
 g.innerHTML=`<h3>${esc(title)}</h3><div class="v700-list"></div>`;
 const l=g.querySelector('.v700-list');rows.forEach(r=>l.appendChild(r));return g;
}
function lastBackupHint(){
 const at=db&&db.database&&db.database.meta&&db.database.meta.lastFullBackupAt;
 let t='Never';
 if(at){const d=new Date(at);if(!isNaN(d))t=d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});}
 return 'Last backup: '+t+' · Imports, backups and reset';
}

function build(){
 const S=$('settings');if(!S||built||$('v700'))return;
 const appearance=S.querySelector(':scope>.v622-appearance'),dbCard=S.querySelector(':scope>.database-settings-card'),
  sources=S.querySelector(':scope>.database-sources-card'),portable=S.querySelector(':scope>.portable-data-card');
 const ids=['settingsDbDistrict','settingsDbDivision','settingsDbDirector','settingsDbBackupReminder','settingsDbExplorerDefault','settingsDbSuccessNotices'];
 const ctl={};ids.forEach(i=>ctl[i]=$(i));
 const reset=S.querySelector('button[onclick*="resetAllColumnWidths"]'),save=S.querySelector('button[onclick*="saveDatabasePreferencesV316"]');
 if(!appearance||!dbCard||!sources||!portable||!reset||!save||ids.some(i=>!ctl[i]))return;/* unexpected markup: leave Settings as it is */
 const tableCard=reset.closest('.card'),dataCard=[...S.querySelectorAll(':scope>.card')].find(c=>c.querySelector('button[onclick*="openResetConfirmation"]'));
 if(!tableCard||!dataCard)return;

 const root=document.createElement('div');root.id='v700';

 /* 1 Appearance: the existing card (its change handler is on the card), flattened by CSS */
 const g1=document.createElement('section');g1.className='v700-group';
 g1.innerHTML='<h3>Appearance</h3><div class="v700-list v700-theme"></div>';
 g1.querySelector('.v700-list').appendChild(appearance);
 root.appendChild(g1);

 /* 2 Division */
 root.appendChild(group('Division',[
  row('pin','blue','District','Your Toastmasters district number',ctl.settingsDbDistrict),
  row('flag','green','Division','The division letter, for example G',ctl.settingsDbDivision),
  row('crown','gold','Division Director','Who leads the division',ctl.settingsDbDirector)]));

 /* 3 Reminders */
 const sw=document.createElement('label');sw.className='v700-switch';sw.appendChild(ctl.settingsDbSuccessNotices);sw.insertAdjacentHTML('beforeend','<span class="v700-knob" aria-hidden="true"></span>');
 root.appendChild(group('Reminders',[
  row('bell','violet','Backup reminder','How often to remind you to save a backup file',ctl.settingsDbBackupReminder),
  row('msg','cyan','Show a message after each save','Warnings are always shown',sw)]));

 /* 4 Tables */
 const g4=group('Tables',[
  row('table','blue','Table for Browse records','The table that opens first',ctl.settingsDbExplorerDefault),
  row('cols','green','Column widths','Put every table back to its normal widths',reset)]);
 root.appendChild(g4);

 /* Save, once, under the groups that it saves */
 const bar=document.createElement('div');bar.className='v700-save';
 bar.appendChild(save);root.appendChild(bar);

 /* 5 Data & backups: one row that opens the app's own Database & Imports page */
 const go=document.createElement('button');go.type='button';go.className='v700-row v700-nav';go.id='v700DataRow';
 go.innerHTML=`<i class="v700-ic t-cyan">${svg('db')}</i><div class="v700-txt"><b>Data &amp; backups</b><small></small></div><i class="v700-chev" aria-hidden="true"></i>`;
 go.addEventListener('click',()=>{if(typeof window.openDataHubV316==='function')window.openDataHubV316();else location.hash='data-hub';});
 const g5=document.createElement('section');g5.className='v700-group';g5.innerHTML='<h3>Data</h3><div class="v700-list"></div>';
 g5.querySelector('.v700-list').appendChild(go);root.appendChild(g5);

 /* the original cards stay in the page, hidden: nothing is deleted */
 [dbCard,sources,tableCard,portable,dataCard].forEach(c=>c.classList.add('v700-gone'));
 S.insertBefore(root,S.firstChild);
 S.classList.add('v700-on');
 built=true;refresh();
}

function setText(el,t){if(!el)return;const n=[...el.childNodes].find(c=>c.nodeType===3&&c.nodeValue.trim());if(n){if(n.nodeValue.trim()!==t)n.nodeValue=t;}else if(el.textContent!==t)el.textContent=t;}
function refresh(){
 if(!built)return;
 setText(document.querySelector('#v700 button[onclick*="saveDatabasePreferencesV316"]'),'Save');
 setText(document.querySelector('#v700 button[onclick*="resetAllColumnWidths"]'),'Reset');
 const h=$('v700DataRow');if(h){const s=h.querySelector('small'),t=lastBackupHint();if(s&&s.textContent!==t)s.textContent=t;}
}

/* ---- small fixes ---- */
/* Names & Aliases count in plain words, zero parts dropped */
const ALIAS=/^\s*(\d+) with identity data\s*·\s*(\d+) 中文名\s*·\s*(\d+) aliases\s*$/;
function plainAliasCount(){
 const b=$('memberAliasCount');if(!b)return;
 const m=ALIAS.exec(b.textContent);if(!m)return;
 const parts=[];
 if(+m[1])parts.push(m[1]+(m[1]==='1'?' member':' members'));
 if(+m[3])parts.push(m[3]+(m[3]==='1'?' nickname':' nicknames'));
 if(+m[2])parts.push(m[2]+' 中文名');
 b.textContent=parts.length?parts.join(' · '):'No names yet';
}
/* history tags that come from a fixed map; the rows' free text is left alone */
const TAGS={Canonical:'All data',Database:'Data'};
function plainHistoryTags(){
 document.querySelectorAll('#dataUpdateHistory .data-update-kind').forEach(k=>{
  const t=k.textContent.trim();if(TAGS[t])k.textContent=TAGS[t];
 });
}

/* ---- About this data: short plain bullets (max 3 per topic, no internal names), set on the existing elements ---- */
const ABOUT=[
 ['Central data source','One shared set of data',['Every page reads from one shared set of data.','Imports and edits update it once; every page follows.']],
 ['Data onboarding','Spreadsheet and CSV',['Official Toastmasters CSVs are the best source for members and officers.','The spreadsheet export lets you edit most other data in Excel.','The full backup file also keeps agendas and meeting images.']],
 ['Canonical database','Your data',['Imports and edits are saved in one place.','Pages only read it; totals are worked out, not stored twice.']],
 ['Browser data storage','Where it is saved',['Your data is saved in this browser, with a safety copy.','Only small preferences are kept anywhere else.']],
 ['Members list rules','Members list',['Use the Members list CSV from Toastmasters.','Each club’s starting count stays at its 1 July number.','Names show in the directory, never on slides.']],
 ['Officers list notes','Officers list',['Use the Officers list CSV from Toastmasters.','It has no training status, so officers show “Unknown” until you set it.']],
 ['Visit emails','Visit reports',['Choose the visit emails you saved from Toastmasters.','Club, Area and visit date are read and matched for you.','Files are read on this computer and never uploaded.']],
 ['Daily dashboard date safety','Dashboard dates',['Older dashboard data never replaces newer data.','You can override this when you are sure.']],
 ['Names and nicknames','Names and nicknames',['Chinese names and nicknames belong to the person, in every club.','The Toastmasters name is never changed.']]];
const AUDIT_NOTE=['Built into the app: the Pathways list, timing rules, templates and brand assets.','Spreadsheet export: clubs, members, officers, training, contests and events.','Full backup: everything, including agendas and meeting images.'];
function bullets(el,list){
 if(!el)return;const key=list.join('|');
 if(el.dataset.v700b===key&&el.querySelector(':scope>.v700-bul'))return;
 el.dataset.v700b=key;el.innerHTML='<ul class="v700-bul">'+list.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>';
}
function aboutText(){
 const items=[...document.querySelectorAll('#v699About .v699-about-item')];if(!items.length)return;
 items.forEach(it=>{
  const h=it.querySelector(':scope>h4');if(!h)return;
  if(!it.dataset.v700k)it.dataset.v700k=h.textContent.trim();
  const def=ABOUT.find(a=>a[0]===it.dataset.v700k);
  if(def){
   if(h.textContent!==def[1])h.textContent=def[1];
   const body=it.querySelector(':scope>*:not(h4)');
   if(body){
    const hero=body.classList.contains('data-hub-hero')?body.querySelector('p'):null;
    if(hero){[...body.children].forEach(c=>{if(!c.contains(hero))c.style.display='none';});[...hero.parentElement.children].forEach(c=>{if(c!==hero)c.style.display='none';});bullets(hero,def[2]);}
    else bullets(body.querySelector('.ti-sync-warning')?body.querySelector('.ti-sync-warning'):body,def[2]);
   }
  }else if(it.dataset.v700k==='Editable vs. built-in data'){
   const c=it.querySelector('.card');if(!c)return;
   h.textContent='What can be edited';
   const t=c.querySelector('h2');if(t&&t.textContent!=='Built in or editable')t.textContent='Built in or editable';
   const sm=c.querySelector('.section-title .small');if(sm&&sm.textContent!=='Your records are yours to edit; only fixed lists are built in.')sm.textContent='Your records are yours to edit; only fixed lists are built in.';
   bullets($('dataPortabilityAuditNote'),AUDIT_NOTE);
  }
 });
 /* the spreadsheet card gets one short hint line under its title, like the other import cards */
 const ob=document.querySelector('#v699p-pack .onboard-center-card h2');
 if(ob&&!ob.nextElementSibling?.classList.contains('v700-hint')){const p=document.createElement('p');p.className='small v700-hint';p.textContent='Download your data, edit it in Excel, then bring it back.';ob.after(p);}
}
function fixes(){try{plainAliasCount();plainHistoryTags();aboutText();}catch(e){console.error('v700',e);}}

function wrap(name){
 const f=window[name];if(typeof f!=='function'||f.__v700)return;
 const w=function(){const r=f.apply(this,arguments);try{if(built)refresh();else build();fixes();}catch(e){console.error('v700',e);}return r;};
 w.__v700=true;window[name]=w;
}
['render','renderMemberAliasManager','renderDataUpdateHistory','renderDatabaseSettingsV316'].forEach(wrap);

/* "Browse records" (Maintenance) opens the explorer that v699 keeps tucked away: show it for that visit */
(function(){
 const f=window.openDatabaseExplorerV316;if(typeof f!=='function'||f.__v700)return;
 const w=function(){
  const r=f.apply(this,arguments);
  setTimeout(()=>{
   const root=$('v699');if(root)root.classList.add('v700-explorer-on');
   const d=$('v699MaintDetails');if(d)d.open=true;
   const e=document.querySelector('#data-hub details.database-explorer');if(e){e.open=true;e.scrollIntoView({behavior:'smooth',block:'start'});}
  },60);
  return r;
 };
 w.__v700=true;window.openDatabaseExplorerV316=w;
})();

function watch(){
 const a=$('memberAliasCount');if(a&&!a._v700){a._v700=true;new MutationObserver(plainAliasCount).observe(a,{childList:true,characterData:true,subtree:true});}
 ['dataPortabilityAuditNote'].forEach(id=>{const e=$(id);if(e&&!e._v700){e._v700=true;new MutationObserver(()=>{try{aboutText();}catch(_){}}).observe(e,{childList:true});}});
 document.querySelectorAll('#v699About .v699-about-item').forEach(it=>{const e=it.querySelector(':scope>*:not(h4)');if(e&&!e._v700){e._v700=true;new MutationObserver(()=>{try{aboutText();}catch(_){}}).observe(e,{childList:true});}});
 const h=$('dataUpdateHistory');if(h&&!h._v700){h._v700=true;new MutationObserver(plainHistoryTags).observe(h,{childList:true});}
}
function boot(){try{build();fixes();watch();}catch(e){console.error('v700',e);}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
window.addEventListener('hashchange',()=>{setTimeout(()=>{try{if(!built)build();refresh();fixes();watch();}catch(_){}},0);});
})();
