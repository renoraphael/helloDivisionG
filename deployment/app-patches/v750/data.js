<script id="v750-data">
/* v750: behaviour of the rebuilt Data screen. The markup is static and calls the engine directly; this script only
   handles the drop zones, the summary after a file is chosen, the status tiles and counts, History and the record browser.
   No import, export or storage logic lives here. */
(function(){
'use strict';
if(window.__hdgV750)return;window.__hdgV750=true;
const $=id=>document.getElementById(id);
const hub=$('data-hub');if(!hub)return;
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const setText=(el,t)=>{if(el&&el.textContent!==t)el.textContent=t;};
const fire=(el,t)=>el.dispatchEvent(new Event(t,{bubbles:true}));
function dayOf(v){
 if(!v)return null;
 const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(String(v));
 if(m)return new Date(+m[1],+m[2]-1,+m[3]);
 const d=new Date(v);return isNaN(d)?null:new Date(d.getFullYear(),d.getMonth(),d.getDate());
}
const fmt=v=>{const d=dayOf(v);return d?d.getDate()+' '+MON[d.getMonth()]+' '+d.getFullYear():'';};
const today=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());};
const size=n=>n<1024?n+' B':n<1048576?Math.round(n/1024)+' KB':(n/1048576).toFixed(1)+' MB';

/* ---- drop zones and file rows ---- */
hub.querySelectorAll('.ds-drop').forEach(dz=>{
 const input=$(dz.dataset.input);if(!input)return;
 const hint=dz.querySelector('small'),base=hint.textContent,multi=input.multiple;
 dz.addEventListener('click',()=>input.click());
 dz.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();input.click();}});
 ['dragenter','dragover'].forEach(t=>dz.addEventListener(t,e=>{e.preventDefault();dz.classList.add('over');}));
 ['dragleave','dragend'].forEach(t=>dz.addEventListener(t,()=>dz.classList.remove('over')));
 dz.addEventListener('drop',e=>{
  e.preventDefault();dz.classList.remove('over');
  const fl=e.dataTransfer&&e.dataTransfer.files;if(!fl||!fl.length)return;
  const ok=(input.accept||'').split(',').map(s=>s.trim().toLowerCase()).filter(s=>s.startsWith('.'));
  const good=[...fl].filter(f=>!ok.length||ok.some(x=>f.name.toLowerCase().endsWith(x)));
  if(!good.length){dz.classList.add('bad');hint.textContent='That file type is not supported. '+base;setTimeout(()=>{dz.classList.remove('bad');hint.textContent=base;},3500);return;}
  const dt=new DataTransfer();(multi?good:[good[0]]).forEach(f=>dt.items.add(f));
  input.files=dt.files;fire(input,'change');
 });
});
function fileRow(row){
 const input=$(row.dataset.file),has=!!(input&&input.files&&input.files.length);
 const dz=hub.querySelector('.ds-drop[data-input="'+row.dataset.file+'"]');
 row.hidden=!has;if(dz)dz.hidden=has;
 row.closest('.dh-import').classList.toggle('dh-active',has);
 if(!has)return;
 const f=input.files[0],b=row.querySelector('b');
 setText(b,f.name);b.title=f.name;setText(row.querySelector('small'),size(f.size));
}
hub.addEventListener('click',e=>{
 const r=e.target.closest('[data-replace],[data-pick]');if(!r)return;
 const i=$(r.dataset.replace||r.dataset.pick);if(i)i.click();
});
const restore=hub.querySelector('[data-restore]');
restore.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('importFile').click();}});

/* ---- summary after a file is chosen (reads the engine's parsed rows) ---- */
function sheetField(id){
 const s=$(id),f=hub.querySelector('[data-sheet="'+id+'"]');
 if(s&&f)f.hidden=[...s.options].filter(o=>o.text.trim()&&!/^[—–-]$/.test(o.text.trim())).length<2;
}
function review(line,ok,why,more,text,bad,reason){
 setText($(line),text);
 const k=$(ok);setText(k,bad?'Check the columns':'✓\u2002Columns recognised');k.classList.toggle('bad',bad);
 const w=$(why),m=$(more);
 w.hidden=!reason;setText(w,reason);
 if(reason&&m.dataset.reason!==reason)m.open=true;   /* opens once per reason; the reader may close it again */
 m.dataset.reason=reason;
}
const filled=rows=>rows.filter(r=>Object.values(r).some(v=>String(v).trim()!==''));
const val=id=>($(id)&&$(id).value)||'';
const count=(n,word)=>n+' '+word+(n===1?'':'s');
const clubsIn=(rows,col)=>col?new Set(rows.map(r=>String(r[col]||'').trim()).filter(Boolean)).size:0;
const nameColumns=headers=>['First Name','Middle Name','Last Name'].filter(l=>headers.some(h=>normalized(h)===normalized(l)));
const combined=have=>have.map(l=>l.replace(/ Name$/,'')).join(' + ')+' Name (combined)';
function noneLabel(id,parts){
 const s=$(id),o=s&&[...s.options].find(x=>x.value==='');
 if(o)setText(o,parts||'— none —');
}
function members(){
 const wrap=$('membershipMappingWrap');sheetField('membershipSheet');
 if(wrap.style.display==='none'||typeof membershipRawRows==='undefined'||!membershipRawRows.length){$('dhMemMore').dataset.reason='';return;}
 let parts=false,suspicious=false;
 try{parts=membershipNamePartsAvailable();suspicious=membershipMappingIsSuspicious();}catch(_){}
 noneLabel('mapMemberName',parts?combined(nameColumns(membershipHeaders)):'');
 const rows=filled(membershipRawRows),club=val('mapClubNumber')||val('mapClubName');
 const miss=[];
 if(!val('mapMemberName')&&!parts)miss.push('member name');
 if(!val('mapMemberId'))miss.push('member ID');
 if(!club)miss.push('club number or name');
 review('dhMemLine','dhMemCols','dhMemWhy','dhMemMore',
  count(rows.length,'member')+' · '+count(clubsIn(rows,club),'club')+' · file from '+fmt(val('membershipImportDate')||today()),
  !!miss.length||suspicious,
  suspicious?'Opened because the member name looks like the club name. Please check the columns.'
   :miss.length?'Opened because this file has no recognised '+miss.join(', ')+' column. Please choose it below.':'');
 setText($('dhMemMiss'),val('membershipSyncMode')==='update'?'Members not in this file will be kept as they are.':'Members not in this file will be marked inactive.');
}
function officers(){
 const wrap=$('officerMappingWrap');sheetField('officerSheet');
 if(wrap.style.display==='none'||typeof officerRawRows==='undefined'||!officerRawRows.length){$('dhOffMore').dataset.reason='';return;}
 const have=['First Name','Middle Name','Last Name'].filter(l=>officerHeaders.includes(l));
 const parts=have.includes('First Name')||have.includes('Last Name');
 noneLabel('mapOfficerName',parts?combined(have):'');
 const rows=filled(officerRawRows),club=val('mapOfficerClubNumber')||val('mapOfficerClubName'),name=val('mapOfficerName');
 const miss=[];
 if(!name&&!parts)miss.push('officer name');
 if(!val('mapOfficerRole'))miss.push('role');
 if(!club)miss.push('club number or name');
 const clash=!!name&&!parts&&(name===val('mapOfficerRole')||name===val('mapOfficerClubName'));
 review('dhOffLine','dhOffCols','dhOffWhy','dhOffMore',
  count(rows.length,'officer row')+' · '+count(clubsIn(rows,club),'club')+' · file from '+fmt(val('officerImportDate')||today()),
  !!miss.length||clash,
  clash?'Opened because the officer name uses the same column as the role or club. Please check the columns.'
   :miss.length?'Opened because this file has no recognised '+miss.join(', ')+' column. Please choose it below.':'');
}
$('dhMemChange').addEventListener('click',()=>{$('dhMemMore').open=true;const s=$('membershipSyncMode');s.scrollIntoView({block:'center'});s.focus();});

/* ---- Data status tiles and card counts ---- */
const days=d=>Math.round((dayOf(today())-d)/86400000);
function age(n){
 if(n<=0)return 'today';if(n===1)return 'yesterday';if(n<31)return n+' days ago';
 if(n<365){const m=Math.round(n/30);return m+(m===1?' month ago':' months ago');}
 const y=Math.round(n/365);return y+(y===1?' year ago':' years ago');
}
/* green within a week, amber within a month, red when older or never */
const state=n=>n==null?'bad':n<=7?'good':n<=30?'warn':'bad';
function updated(card,value){
 const d=dayOf(value),pill=$(card).querySelector('[data-pill]');
 setText($(card).querySelector('[data-date]'),d?fmt(value):'never');
 const fresh=!!d&&days(d)<=7;
 setText(pill,fresh?'Up to date':'Update due');
 pill.classList.toggle('good',fresh);pill.classList.toggle('warn',!fresh);
}
function lastVisitImport(){
 const s=((db.database&&db.database.sources)||[]).find(x=>x.dataset==='reports');
 if(s)return s.recordedAt;
 return (db.reports||[]).filter(r=>r.type==='clubVisit').map(r=>r.date||'').sort().pop()||'';
}
function goalsDate(){
 try{
  const n=(db.clubs||[]).map(c=>String(c.number).padStart(8,'0')).find(x=>window.hdgOfficialCsp&&window.hdgOfficialCsp(x,'2026-2027'));
  const o=n&&window.hdgOfficialCsp(n,'2026-2027');
  return (o&&o.date)||'';
 }catch(_){return '';}
}
function tile(key,value,never,note,broken){
 const el=hub.querySelector('[data-fr="'+key+'"]'),d=dayOf(value),n=d?days(d):null;
 const s='s-'+(broken?'bad':state(n));
 ['s-good','s-warn','s-bad'].forEach(c=>el.classList.toggle(c,c===s));
 setText(el.querySelector('b'),d?fmt(value):never);
 setText(el.querySelector('small'),[note&&d?note:'',d?age(n):''].filter(Boolean).join(' · '));
}
function tiles(){
 const sync=(db.ui&&db.ui.tiDashboardSync)||{},meta=(db.database&&db.database.meta)||{};
 const save=window.__HELLO_DIVISION_G_LAST_SAVE__||{},stored=(typeof DURABLE_STORAGE!=='undefined'&&DURABLE_STORAGE.lastMeta)||{};
 const badge=$('storageHealthBadge');
 tile('sync',sync.sourceDate||sync.importedAt,'Not yet');
 tile('members',((db.membershipImports||[])[0]||{}).date,'Not yet');
 tile('officers',((db.officerImports||[])[0]||{}).date,'Not yet');
 tile('goals',goalsDate(),'Not yet');
 tile('saved',save.savedAt||stored.savedAt,'Not yet',badge.textContent.trim(),!badge.classList.contains('good')&&!badge.classList.contains('neutral'));
 tile('backup',meta.lastFullBackupAt,'Never');
}
function counts(){
 const set=(k,t)=>setText(hub.querySelector('[data-count="'+k+'"]'),t);
 set('members',count((db.memberRecords||[]).filter(m=>m.active!==false).length,'member'));
 set('officers',count((db.officerRecords||[]).length,'officer'));
 set('visits',(db.reports||[]).filter(r=>r.type==='clubVisit').length===1?'report':'reports');
}
/* a status tile jumps to the part it reports on */
hub.querySelector('.dh-fresh').addEventListener('click',e=>{
 const b=e.target.closest('.dh-fr');if(!b)return;
 const id=b.dataset.go,target=$(id);
 if(id==='dhDashboard'||id==='dhStorage')$('dhAdvanced').open=true;
 /* Advanced draws its lists as it opens, so scroll once they are in place */
 setTimeout(()=>target.scrollIntoView({behavior:'smooth',block:'start'}),200);
});

/* ---- History: an icon per kind of change ---- */
const KINDS={Membership:['members','people'],Exco:['officers','crown'],'TI Dashboard':['dashboard','sync'],'AD Visits':['visits','mail'],Data:['','db'],'All data':['','db']};
const ICONS={"people": "<circle cx=\"9\" cy=\"8\" r=\"3.2\"/><path d=\"M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6\"/><circle cx=\"17\" cy=\"9\" r=\"2.5\"/><path d=\"M16 14.2c2.9.3 5 2.6 5 5.8\"/>", "crown": "<path d=\"M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z\"/>", "sync": "<path d=\"M20 11a8 8 0 0 0-14.6-4.5M4 4v3h3M4 13a8 8 0 0 0 14.6 4.5M20 20v-3h-3\"/>", "mail": "<rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"3\"/><path d=\"M3.5 7.5l8.5 6 8.5-6\"/>", "db": "<ellipse cx=\"12\" cy=\"6\" rx=\"7\" ry=\"3\"/><path d=\"M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6\"/>"};
function timeline(){
 $('dataUpdateHistory').querySelectorAll('.data-update-row').forEach(row=>{
  const slot=row.querySelector('.data-update-icon');if(!slot||slot.dataset.done)return;
  const tag=row.querySelector('.data-update-kind'),pick=KINDS[((tag||{}).textContent||'').trim()]||['','db'];
  slot.dataset.done='1';
  if(pick[0]){slot.classList.add('t-'+pick[0]);if(tag)tag.classList.add('t-'+pick[0]);}
  slot.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+ICONS[pick[1]]+'</svg>';
 });
}
const renderHistory=window.renderDataUpdateHistory;
window.renderDataUpdateHistory=function(){const r=renderHistory.apply(this,arguments);timeline();return r;};

let historySig='';
function status(){
 if(typeof db==='undefined'||!db)return;
 if(typeof renderDataHubStatus==='function')renderDataHubStatus();
 tiles();counts();
 updated('dhMembers',((db.membershipImports||[])[0]||{}).date);
 updated('dhOfficers',((db.officerImports||[])[0]||{}).date);
 updated('dhVisits',lastVisitImport());
 const meta=(db.database&&db.database.meta)||{};
 setText($('dhBackupDate'),'Everything, including agendas and images. Last backup: '+(fmt(meta.lastFullBackupAt)||'never')+'.');
 const sources=(db.database&&db.database.sources)||[];
 const sig=sources.length+'|'+((sources[0]||{}).id||'')+'|'+((db.membershipImports||[])[0]||{}).id+'|'+((db.officerImports||[])[0]||{}).id;
 if(sig!==historySig||!$('dataUpdateHistory').firstElementChild){historySig=sig;renderDataUpdateHistory();}
 timeline();
 const rows=$('dataUpdateHistory').querySelectorAll('.data-update-row').length,all=$('dhHistoryAll');
 all.hidden=rows<=5;
 setText(all,$('dataUpdateHistory').classList.contains('dh-all')?'Show fewer':'Open all');
}
$('dhHistoryAll').addEventListener('click',()=>{$('dataUpdateHistory').classList.toggle('dh-all');status();});

/* ---- record browser: search, numbers to the right, club numbers without leading zeros (display only) ---- */
const CLUBNO=/^(number|club number|club no\.?|club #)$/i;
function explorer(){
 const table=$('databaseExplorerTable').querySelector('table');if(!table)return;
 const club=[...table.querySelectorAll('thead th')].map(th=>CLUBNO.test(th.textContent.trim()));
 const q=$('dhExploreSearch').value.trim().toLowerCase();
 table.querySelectorAll('tbody tr').forEach(tr=>{
  [...tr.children].forEach((td,i)=>{
   const t=td.textContent.trim();
   if(club[i]&&/^0+\d{4,}$/.test(t))td.textContent=t.replace(/^0+/,'');
   td.classList.toggle('dh-num',/^[\d.,]+%?$/.test(td.textContent.trim()));
  });
  tr.hidden=!!q&&!tr.textContent.toLowerCase().includes(q);
 });
}
const renderExplorer=window.renderDatabaseExplorer;
window.renderDatabaseExplorer=function(){const r=renderExplorer.apply(this,arguments);explorer();return r;};
$('dhExploreSearch').addEventListener('input',explorer);
$('databaseExplorerDataset').addEventListener('change',()=>{$('dhExploreSearch').value='';explorer();});

/* ---- Advanced: draw its lists when it is opened ---- */
function advanced(){
 if(!$('dhAdvanced').open)return;
 try{renderMemberAliasManager();renderTiSyncStatus();renderDatabaseExplorer();verifyDurableStorageHealth(false);}catch(e){console.error('v750',e);}
}
$('dhAdvanced').addEventListener('toggle',advanced);
const openExplorer=window.openDatabaseExplorerV316;
if(typeof openExplorer==='function')window.openDatabaseExplorerV316=function(){$('dhAdvanced').open=true;return openExplorer.apply(this,arguments);};

/* ---- run while the screen is shown ---- */
function tick(){
 if(hub.hidden||document.hidden)return;
 try{hub.querySelectorAll('.dh-file').forEach(fileRow);members();officers();status();}catch(e){console.error('v750',e);}
}
setInterval(tick,600);
document.addEventListener('change',e=>{const id=(e.target&&e.target.id)||'';if(/^(membershipFile|membershipSyncMode|membershipSheet|membershipImportDate|officerFile|officerSheet|officerImportDate)$|^map/.test(id))setTimeout(tick,150);});
window.addEventListener('hashchange',()=>setTimeout(tick,0));
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(tick,0));else setTimeout(tick,0);
})();
</script>
