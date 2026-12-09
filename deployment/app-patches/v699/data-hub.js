/* v699 (owner request 9 December 2026): Database & Imports in the iPhone-app style. Status first (freshness tiles),
   imports as tiles that open the existing cards in place, one Maintenance card, collapsed Names & Aliases, Backup
   with a separate danger area, a compact history timeline, and the long explanations behind one disclosure.
   Existing DOM nodes are MOVED, never cloned or rebuilt, so ids, file inputs and handlers keep working. The
   layout is built once and only the dates, ages and history timeline are refreshed after the app renders. */
(function(){
'use strict';
if(window.__hdgV699)return;window.__hdgV699=true;
const $=id=>document.getElementById(id);
const P={
 sync:'<path d="M20 11a8 8 0 0 0-14.6-4.5M4 4v3h3M4 13a8 8 0 0 0 14.6 4.5M20 20v-3h-3"/>',
 people:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c2.9.3 5 2.6 5 5.8"/>',
 crown:'<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
 chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
 shield:'<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
 save:'<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
 mail:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3.5 7.5l8.5 6 8.5-6"/>',
 table:'<rect x="3.5" y="4" width="17" height="16" rx="3"/><path d="M3.5 10h17M3.5 15h17M9.5 4v16"/>',
 wrench:'<path d="M14.5 6a4 4 0 0 0 5 5l-9.5 9.5a2.1 2.1 0 0 1-3-3zM14.5 6l-1.5-1.5"/>',
 db:'<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
 tag:'<path d="M3.5 12.5V4.5h8l9 9-8 8z"/><circle cx="8" cy="9" r="1.3"/>',
 clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
 warn:'<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
 info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
 upload:'<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
 dot:'<circle cx="12" cy="12" r="3"/>'};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${P[k]||P.dot}</svg>`;
const chip=(k,tone)=>`<i class="v699-ic t-${tone||'blue'}">${svg(k)}</i>`;
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const today=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate());};
function parseDate(v){
 if(!v)return null;
 const s=String(v),m=/^(\d{4})-(\d\d)-(\d\d)/.exec(s);
 if(m)return new Date(+m[1],+m[2]-1,+m[3]);
 const d=new Date(s);return isNaN(d)?null:new Date(d.getFullYear(),d.getMonth(),d.getDate());
}
const days=d=>Math.round((today()-d)/86400000);
function ageLabel(n){
 if(n<=0)return 'today';if(n===1)return 'yesterday';if(n<31)return n+' days ago';
 if(n<365){const m=Math.round(n/30);return m+(m===1?' month ago':' months ago');}
 const y=Math.round(n/365);return y+(y===1?' year ago':' years ago');
}
const tone=n=>n==null?'red':n<=7?'green':n<=30?'gold':'red';
const pretty=d=>typeof prettyDate==='function'?prettyDate(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')):d.toDateString();

/* ---- freshness values, read from the app's own data ---- */
function dcpDate(){
 try{
  const club=(db.clubs||[]).map(c=>String(c.number).padStart(8,'0')).find(n=>window.hdgOfficialCsp&&window.hdgOfficialCsp(n,'2026-2027'));
  const o=club&&window.hdgOfficialCsp(club,'2026-2027');
  return o&&o.date?o.date:null;
 }catch(_){return null;}
}
function freshness(){
 const sync=(db.ui&&db.ui.tiDashboardSync)||{};
 const meta=(db.database&&db.database.meta)||{};
 const save=(window.__HELLO_DIVISION_G_LAST_SAVE__||{}),dm=(typeof DURABLE_STORAGE!=='undefined'&&DURABLE_STORAGE.lastMeta)||{};
 const badge=$('storageHealthBadge');
 const storageState=badge?badge.textContent.trim():'Checking';
 const storageTone=badge&&badge.classList.contains('good')?'green':badge&&badge.classList.contains('neutral')?'blue':'red';
 return [
  {id:'sync',icon:'sync',label:'Daily dashboard',date:sync.sourceDate||sync.importedAt,target:'sync',never:'Not yet'},
  {id:'members',icon:'people',label:'Members list',date:(db.membershipImports||[])[0]?.date,target:'members',never:'Not yet'},
  {id:'exco',icon:'crown',label:'Officers list',date:(db.officerImports||[])[0]?.date,target:'exco',never:'Not yet'},
  {id:'dcp',icon:'chart',label:'Club goals report',date:dcpDate(),target:'sync',never:'Not yet'},
  {id:'storage',icon:'shield',label:'Saved on this computer',date:save.savedAt||dm.savedAt,state:storageState,forceTone:storageTone,target:'maint',never:'Not yet'},
  {id:'backup',icon:'save',label:'Last backup file',date:meta.lastFullBackupAt,target:'backup',never:'Never'}
 ];
}
function renderFresh(){
 const host=$('v699Fresh');if(!host)return;
 const html=freshness().map(f=>{
  const d=parseDate(f.date),n=d?days(d):null;
  let t=tone(n);if(f.id==='storage'&&f.forceTone==='red')t='red';else if(f.id==='storage'&&f.forceTone==='blue'&&d)t=tone(n);
  const stat=d?pretty(d):f.never,sub=d?ageLabel(n):'';
  return `<button type="button" class="v699-fr t-${t}" data-go="${f.target}" aria-label="${esc(f.label+': '+stat+(sub?', '+sub:''))}">
   ${chip(f.icon,t)}<span class="v699-fr-l">${esc(f.label)}</span><b>${esc(stat)}</b><small>${esc(f.state&&d?f.state+' · '+sub:sub||(f.state||''))}</small></button>`;
 }).join('');
 if(host.dataset.sig!==html){host.dataset.sig=html;host.innerHTML=html;}
}

/* ---- layout ---- */
let built=false,openKey=null;
const panels={};
const hub=()=>$('data-hub');
const cardOf=el=>{let n=el;while(n&&n.parentElement&&n.parentElement!==hub())n=n.parentElement;return n&&n.parentElement===hub()?n:null;};
function head(icon,t,title,sub,extra){
 const d=document.createElement('div');d.className='v699-sh';
 d.innerHTML=`${chip(icon,t)}<div><h3>${esc(title)}</h3><p>${esc(sub)}</p></div>${extra||''}`;return d;
}
function section(id,icon,t,title,sub){
 const s=document.createElement('section');s.className='v699-sec';s.id=id;s.appendChild(head(icon,t,title,sub));return s;
}
function steps(){
 const o=document.createElement('ol');o.className='v699-steps';
 o.innerHTML=['Choose','Check','Preview','Confirm'].map((s,i)=>`<li data-s="${i}"><i>${i+1}</i>${s}</li>`).join('');return o;
}
function watchSteps(ol,card,wrapId,infoId,btnSel){
 const wrap=card.querySelector('#'+wrapId),info=card.querySelector('#'+infoId);
 const upd=()=>{
  const checked=wrap&&wrap.style.display!=='none'&&wrap.offsetParent!==null||(wrap&&wrap.style.display==='block');
  const prev=!!(info&&info.textContent.trim());
  const a=prev?2:checked?1:0;
  ol.querySelectorAll('li').forEach((li,i)=>{li.classList.toggle('on',i===a);li.classList.toggle('done',i<a);});
 };
 upd();
 if(wrap)new MutationObserver(upd).observe(wrap,{attributes:true,attributeFilter:['style','hidden']});
 if(info)new MutationObserver(upd).observe(info,{childList:true,characterData:true,subtree:true});
 const f=wrap&&wrap.parentElement&&wrap.parentElement.querySelector('input[type=file]');
 if(f)f.addEventListener('change',()=>setTimeout(upd,60));
 const b=btnSel&&wrap&&wrap.querySelector(btnSel);/* the Sync / Import button */
 if(b)b.addEventListener('click',()=>{ol.querySelectorAll('li').forEach((li,i)=>{li.classList.toggle('done',i<=3);li.classList.remove('on');});});
}

function build(){
 const H=hub();if(!H||built||$('v699'))return;
 const find=sel=>H.querySelector(sel);
 const hero=find(':scope>.data-hub-hero'),onboard=find(':scope>.onboard-center-card'),durable=find(':scope>.durable-storage-card'),
  control=$('databaseControlCenter'),sync=find(':scope>.ti-sync-card'),central=find(':scope>.central-db-card'),audit=$('dataPortabilityAuditCard'),
  alias=find(':scope>.member-alias-manager-card'),util=find(':scope>.data-utility-card'),histCard=find(':scope>.data-update-history-card');
 const memb=cardOf($('membershipFile')),exco=cardOf($('officerFile')),visit=cardOf($('dataHubVisitImportSummary'));
 if(![hero,onboard,durable,control,sync,central,audit,alias,util,histCard,memb,exco,visit].every(Boolean))return;/* unexpected markup: leave the page untouched */
 const root=document.createElement('div');root.id='v699';

 /* 1 freshness */
 const s1=section('v699Status','clock','blue','Data status','When each part was last updated');
 const fr=document.createElement('div');fr.id='v699Fresh';fr.className='v699-fresh';s1.appendChild(fr);

 /* 2 import tiles + the existing cards, opened in place */
 const s2=section('v699Import','upload','cyan','Import','Bring in new data. Nothing changes until you confirm.');
 const grid=document.createElement('div');grid.className='v699-tiles';grid.id='v699Tiles';s2.appendChild(grid);
 const mc0=()=>(db.memberRecords||[]).filter(m=>m.active!==false).length,oc0=()=>(db.officerRecords||[]).length;
 const defs=[
  {k:'sync',icon:'sync',t:'blue',title:'Daily dashboard',card:sync,stat:()=>{const m=(db.ui&&db.ui.tiDashboardSync)||{};return m.sourceDate?'Synced':'Not synced yet';},detail:'Update clubs and goals from Toastmasters'},
  {k:'members',icon:'people',t:'green',title:'Members list (CSV)',card:memb,stat:()=>mc0()+' members',detail:'Update who is in each club',steps:['membershipMappingWrap','membershipPreviewInfo','.btn.primary']},
  {k:'exco',icon:'crown',t:'gold',title:'Officers list (CSV)',card:exco,stat:()=>oc0()+' officers',detail:'Update each club\'s officers',steps:['officerMappingWrap','officerPreviewInfo','.btn.primary']},
  {k:'visits',icon:'mail',t:'violet',title:'Visit reports',card:visit,stat:()=>{const n=(db.reports||[]).filter(r=>r.type==='clubVisit').length;return n+' report'+(n===1?'':'s');},detail:'Add Area Director visit emails'},
  {k:'pack',icon:'table',t:'cyan',title:'Spreadsheet export',card:onboard,stat:()=>'Edit in Excel',detail:'Download, edit, then bring it back'}];
 const panelHost=document.createElement('div');panelHost.className='v699-panels';
 defs.forEach(d=>{
  const b=document.createElement('button');b.type='button';b.className='v699-tile t-'+d.t;b.dataset.key=d.k;b.setAttribute('aria-expanded','false');
  b.innerHTML=`<span class="v699-tile-top">${chip(d.icon,d.t)}<span class="v699-tile-t">${esc(d.title)}</span><i class="v699-chev" aria-hidden="true">${svg('dot')}</i></span><b class="v699-tile-stat"></b><small>${esc(d.detail)}</small>`;
  b._stat=d.stat;grid.appendChild(b);
  const p=document.createElement('div');p.className='v699-panel';p.dataset.key=d.k;p.hidden=true;p.id='v699p-'+d.k;
  if(d.steps){const ol=steps();p.appendChild(ol);p.appendChild(d.card);watchSteps(ol,d.card,d.steps[0],d.steps[1],d.steps[2]);}
  else p.appendChild(d.card);
  panelHost.appendChild(p);panels[d.k]=p;
 });
 s2.appendChild(panelHost);

 /* 3 maintenance: one card, four actions, details behind a toggle */
 const s3=section('v699Maint','wrench','green','Maintenance','Check and look after your data');
 const mc=document.createElement('div');mc.className='v699-card v699-maint';
 const acts=document.createElement('div');acts.className='v699-acts';
 const grab=(root,sel)=>root.querySelector(sel);
 const bHealth=grab(control,'button[onclick*="runDatabaseIntegrityCheckV316"]'),bVerify=grab(durable,'button[onclick*="verifyDurableStorageHealth"]'),
  bExp=grab(control,'button[onclick*="openDatabaseExplorerV316"]'),bSet=grab(control,'button[onclick*="openDatabaseSettingsV316"]');
 [[bHealth,'shield'],[bVerify,'save'],[bExp,'db'],[bSet,'wrench']].forEach(([b,ic])=>{
  if(!b)return;b.classList.add('v699-act');const i=document.createElement('span');i.className='v699-act-i';i.innerHTML=svg(ic);b.prepend(i);acts.appendChild(b);
 });
 mc.appendChild(acts);
 const md=document.createElement('details');md.className='v699-det';md.id='v699MaintDetails';
 md.innerHTML='<summary><span>Details</span><small>Counts and saved copies</small></summary>';
 const mb=document.createElement('div');mb.className='v699-det-body';
 [control,durable,central].forEach(c=>{c.classList.add('v699-flat');mb.appendChild(c);});
 md.appendChild(mb);mc.appendChild(md);s3.appendChild(mc);

 /* 4 names & aliases: collapsed, search first */
 const s4=section('v699Alias','people','violet','Names & Aliases','Add Chinese names and nicknames');
 alias.classList.add('v699-flat');
 const ah=document.createElement('div');ah.className='v699-alias-head';
 const search=$('memberAliasSearch'),count=$('memberAliasCount');
 search.placeholder='Search name, 中文名, nickname, ID or club…';
 const tog=document.createElement('button');tog.type='button';tog.className='v699-link';tog.id='v699AliasToggle';tog.textContent='Show list';
 ah.appendChild(search);if(count)ah.appendChild(count);ah.appendChild(tog);
 const ac=document.createElement('div');ac.className='v699-card v699-alias';ac.appendChild(ah);
 const ab=document.createElement('div');ab.className='v699-alias-body';ab.hidden=true;ab.appendChild(alias);ac.appendChild(ab);
 const setAlias=o=>{ab.hidden=!o;tog.textContent=o?'Hide list':'Show list';tog.setAttribute('aria-expanded',String(o));};
 tog.addEventListener('click',()=>setAlias(ab.hidden));
 search.addEventListener('input',()=>{if(search.value.trim())setAlias(true);});
 search.addEventListener('focus',()=>{});
 s4.appendChild(ac);

 /* 5 backup & restore, danger area apart */
 const s5=section('v699Backup','save','cyan','Backup & Restore','Save a copy, or go back to one');
 const items=[...util.querySelectorAll('.data-utility-item')];
 const ub=document.createElement('div');ub.className='v699-card v699-backup';
 const safe=document.createElement('div');safe.className='v699-safe';
 const danger=document.createElement('div');danger.className='v699-danger';
 danger.innerHTML=`<div class="v699-danger-h">${chip('warn','red')}<div><h4>Danger area</h4><p>These replace or erase your data. You will be asked to confirm.</p></div></div>`;
 items.forEach(it=>{
  const isDanger=!!it.querySelector('[onclick*="loadSampleData"],[onclick*="openResetConfirmation"]');
  (isDanger?danger:safe).appendChild(it);
 });
 ub.appendChild(safe);ub.appendChild(danger);s5.appendChild(ub);

 /* 6 history */
 const s6=section('v699History','clock','gold','History','Recent changes, newest first');
 const hh=document.createElement('div');hh.className='v699-card v699-hist';hh.appendChild($('dataUpdateHistory'));s6.appendChild(hh);

 /* 7 about */
 const ab7=document.createElement('details');ab7.className='v699-about v699-det';ab7.id='v699About';
 ab7.innerHTML=`<summary>${chip('info','blue')}<span>About this data</span><small>How it all works</small></summary>`;
 const abb=document.createElement('div');abb.className='v699-det-body';
 const item=(label,n)=>{if(!n)return;const w=document.createElement('div');w.className='v699-about-item';const h=document.createElement('h4');h.textContent=label;w.appendChild(h);w.appendChild(n);abb.appendChild(w);};
 item('Central data source',hero);
 item('Data onboarding',onboard.querySelector(':scope>div:first-child>p'));
 item('Canonical database',central.querySelector('.central-db-explainer'));
 item('Browser data storage',durable.querySelector('.durable-storage-head p'));
 audit.classList.add('v699-flat');item('Editable vs. built-in data',audit);
 item('Members list rules',memb.querySelector(':scope>.help-box'));
 item('Officers list notes',exco.querySelector(':scope>.help-box'));
 item('Visit emails',visit.querySelector(':scope>.help-box'));
 item('Daily dashboard date safety',sync.querySelector('.ti-sync-warning'));
 item('Names and nicknames',alias.querySelector('.member-alias-help'));
 ab7.appendChild(abb);

 [s1,s2,s3,s4,s5,s6,ab7].forEach(n=>root.appendChild(n));
 H.insertBefore(root,H.firstChild);
 /* originals that are now only decoration */
 [util,histCard].forEach(c=>c.classList.add('v699-gone'));/* now-empty shells */
 H.classList.add('v699-on');

 /* behaviour */
 root.addEventListener('click',e=>{
  const t=e.target.closest('.v699-tile');if(t){togglePanel(t.dataset.key);return;}
  const g=e.target.closest('.v699-fr');if(g)goTo(g.dataset.go);
 });
 built=true;refresh();
}
function togglePanel(key,forceOpen){
 const open=forceOpen||openKey!==key;
 Object.keys(panels).forEach(k=>{panels[k].hidden=!(open&&k===key);});
 document.querySelectorAll('#v699 .v699-tile').forEach(b=>{const on=open&&b.dataset.key===key;b.classList.toggle('open',on);b.setAttribute('aria-expanded',String(on));});
 openKey=open?key:null;
 if(open)setTimeout(()=>panels[key].scrollIntoView({behavior:'smooth',block:'nearest'}),30);
}
function goTo(t){
 if(panels[t]){togglePanel(t,true);const g=$('v699Tiles');if(g)g.scrollIntoView({behavior:'smooth',block:'start'});return;}
 const el=t==='maint'?$('v699Maint'):t==='backup'?$('v699Backup'):null;
 if(t==='maint'){const d=$('v699MaintDetails');if(d)d.open=true;}
 if(el)el.scrollIntoView({behavior:'smooth',block:'start'});
}

/* ---- history timeline ---- */
let histAll=false;
const KIND_ICON={Membership:['people','green'],Exco:['crown','gold'],'TI Dashboard':['sync','blue'],'AD Visits':['mail','violet'],Canonical:['db','cyan']};
const VISIBLE=4;
function decorateHistory(){
 const host=$('dataUpdateHistory');if(!host)return;
 const list=host.querySelector('.data-update-list:not(.v699-done)');if(!list)return;
 list.classList.add('v699-done');
 const rows=[...list.querySelectorAll('.data-update-row')];
 rows.forEach((r,i)=>{
  const kind=(r.querySelector('.data-update-kind')||{}).textContent||'';
  const [ic,t]=KIND_ICON[kind.trim()]||['dot','blue'];
  const slot=r.querySelector('.data-update-icon');if(slot){slot.className='data-update-icon v699-hi t-'+t;slot.innerHTML=svg(ic);}
  r.classList.toggle('v699-extra',i>=VISIBLE);
 });
 list.classList.toggle('v699-all',histAll);
 if(rows.length>VISIBLE){
  const b=document.createElement('button');b.type='button';b.className='v699-link v699-more';
  const label=()=>histAll?'Show fewer':'Show all '+rows.length;
  b.textContent=label();
  b.addEventListener('click',()=>{histAll=!histAll;list.classList.toggle('v699-all',histAll);b.textContent=label();});
  list.after(b);
 }
}

/* ---- plain-words labels: set on the existing elements (textContent / first text node), idempotent ---- */
function setLead(el,text){
 if(!el)return;
 const n=[...el.childNodes].find(c=>c.nodeType===3&&c.nodeValue.trim());
 if(n){if(n.nodeValue.trim()!==text)n.nodeValue=text;}
 else if(el.firstChild)el.insertBefore(document.createTextNode(text),el.firstChild);else el.textContent=text;
}
const q=(sel,root)=>(root||hub()||document).querySelector(sel);
function labelFor(id){const l=q('label[for="'+id+'"]');if(l)return l;const e=$(id);const f=e&&e.closest('.field');return f&&f.querySelector(':scope>label');}
function plain(){
 const H=hub();if(!H||!built)return;
 const T=(el,t)=>{if(el&&el.textContent!==t)el.textContent=t;};
 const btn=(sel,t)=>{const b=q(sel);if(b)setLead(b,t);};
 /* Daily dashboard */
 const sync=q('.ti-sync-card');
 if(sync){
  T(q('.section-title h2',sync),'Daily dashboard');T(q('.section-title .small',sync),'From the official Toastmasters site');
  btn('button[onclick*="dashboards.toastmasters.org"]','Open official dashboard ↗');
  btn('button[onclick*="openOnboardingPasteFromHub"]','Paste dashboard table');
  setLead(q('label.btn',sync),'Upload dashboard CSV');
  btn('button[onclick*="previewTiDashboardSync"]','Preview');
  const lab=labelFor('tiSyncReportingDate');if(lab)T(lab,'Date of the dashboard');
  const lab2=labelFor('tiSyncDivision');if(lab2)T(lab2,'Division (leave blank for all)');
  const lab3=labelFor('tiSyncDashboardText');if(lab3)T(lab3,'Paste the dashboard table here');
 }
 /* Members list */
 const m=$('membershipFile').closest('.v699-panel>.card');
 if(m){
  T(q('.section-title h2',m),'Members list');T(q('.section-title .small',m),'Upload a CSV or Excel file');
  const l=labelFor('membershipFile');if(l)T(l,'Choose file');
  const l2=labelFor('membershipSyncMode');if(l2)T(l2,'Members missing from the file');
  const so=$('membershipSyncMode');if(so&&so.options.length>=2){T(so.options[0],'Mark them inactive');T(so.options[1],'Keep them as they are');}
  const l3=labelFor('membershipSheet');if(l3)T(l3,'Sheet');
  T(q('#membershipMappingWrap .section-title h2'),'Match the columns');T(q('#membershipMappingWrap .section-title .small'),'Checked for you. Change any that are wrong.');
  btn('button[onclick*="applyMembershipImport"]','Import members');
 }
 /* Officers list */
 const o=$('officerFile').closest('.v699-panel>.card');
 if(o){
  T(q('.section-title h2',o),'Officers list');T(q('.section-title .small',o),'Upload a CSV or Excel file');
  const l=labelFor('officerFile');if(l)T(l,'Choose file');
  const l3=labelFor('officerSheet');if(l3)T(l3,'Sheet');
  T(q('#officerMappingWrap .section-title h2'),'Match the columns');T(q('#officerMappingWrap .section-title .small'),'Checked for you. Change any that are wrong.');
  btn('button[onclick*="applyOfficerImport"]','Import officers');
 }
 /* Visit reports */
 const v=$('dataHubVisitImportSummary')&&$('dataHubVisitImportSummary').closest('.v699-panel>.card');
 if(v){
  T(q('.section-title h2',v),'Visit reports');T(q('.section-title .small',v),'Add several emails at once');
  btn('button[onclick*="adVisitEmailInput"]','Choose visit emails');
  btn('button[onclick*="#areas"]','See all reports');
  btn('button[onclick*="downloadVisitReportArchive"]','Download reports');
  const n=(db.reports||[]).filter(r=>r.type==='clubVisit').length;T($('dataHubVisitImportSummary'),n+' visit report'+(n===1?'':'s')+' saved');
 }
 /* Spreadsheet export */
 const ob=q('.onboard-center-card');
 if(ob){
  T(q('.eyebrow',ob),'Spreadsheet');T(q('h2',ob),'Edit your data in Excel');
  btn('button[onclick*="openDataOnboarding"]','Guided import');
  btn('button[onclick*="downloadDivisionDataWorkbook"]','Download spreadsheet');
 }
 /* Maintenance */
 btn('.v699-act[onclick*="runDatabaseIntegrityCheckV316"]','Check my data');
 btn('.v699-act[onclick*="verifyDurableStorageHealth"]','Check saved copy');
 btn('.v699-act[onclick*="openDatabaseExplorerV316"]','Browse records');
 btn('.v699-act[onclick*="openDatabaseSettingsV316"]','Data settings');
 T(q('.database-control-head h2'),'Health of your data');
 const sh=q('.durable-storage-head h2');T(sh,'Saved on this computer');T(q('.durable-storage-head .eyebrow'),'');
 const grid=[...document.querySelectorAll('.durable-storage-grid>div>span')];
 ['Kept in','Main copy','Safety copy','Last saved','Space used'].forEach((t,i)=>T(grid[i],t));
 const cd=q('.central-db-card');
 if(cd){T(q('.section-title h2',cd),'Your data');T(q('.section-title .small',cd),'Everything the dashboard shows');const b=$('centralDbIntegrity');if(b)T(b,'Saved');}
 /* Names */
 const nl=labelFor('memberAliasEditorInput');if(nl)T(nl,'Nicknames');
 btn('button[onclick*="saveMemberAliasFromManager"]','Save names');
 const sc=$('memberAliasScope');if(sc&&sc.options.length>=2)T(sc.options[0],'Members with names saved');
 /* Backup & restore */
 const items=document.querySelectorAll('#v699 .v699-backup .data-utility-item');
 const set=(i,title,small,btnText)=>{const it=items[i];if(!it)return;setLead(it.querySelector('strong'),title);T(it.querySelector('.small'),small);const b=it.querySelector('button,label.btn');if(b)setLead(b,btnText);};
 const find=sel=>[...items].findIndex(it=>it.querySelector(sel));
 let i;
 if((i=find('[onclick*="exportPortableData"]'))>=0)set(i,'Full backup file','Save everything to a file on this computer.','Download backup');
 if((i=find('#importFile'))>=0)set(i,'Restore from a backup','Pick a backup file. We check it first.','Choose file');
 if((i=find('[onclick*="loadSampleData"]'))>=0)set(i,'Sample data','Replace everything with example data.','Use sample data');
 if((i=find('[onclick*="openResetConfirmation"]'))>=0)set(i,'Erase everything','Delete all saved data on this computer.','Erase all data');
}

function refresh(){
 if(!built)return;
 plain();renderFresh();
 document.querySelectorAll('#v699 .v699-tile').forEach(b=>{const s=b.querySelector('.v699-tile-stat');const v=b._stat?b._stat():'';if(s&&s.textContent!==v)s.textContent=v;});
 decorateHistory();
}

/* re-run after the app's own renderers (all by global name, so wrapping works) */
function wrap(name){
 const f=window[name];if(typeof f!=='function'||f.__v699)return;
 const w=function(){const r=f.apply(this,arguments);try{if(built)refresh();else build();}catch(e){console.error('v699',e);}return r;};
 w.__v699=true;window[name]=w;
}
['render','renderDurableStorageHealth','renderTiSyncStatus','renderDataUpdateHistory'].forEach(wrap);
const hostWatch=()=>{const h=$('dataUpdateHistory');if(h&&!h._v699)new MutationObserver(()=>{try{decorateHistory();}catch(e){console.error('v699',e);}}).observe(h,{childList:true});if(h)h._v699=true;};
function boot(){try{build();hostWatch();}catch(e){console.error('v699',e);}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
window.addEventListener('hashchange',()=>{if(location.hash==='#data-hub')setTimeout(()=>{try{refresh();}catch(_){}} ,0);});
/* ages move with the clock */
setInterval(()=>{try{if(built&&!document.hidden)renderFresh();}catch(_){}},60000);
})();
