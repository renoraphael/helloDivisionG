<script id="v750-data">
/* v750: behaviour of the rebuilt Data screen. The markup is static and calls the engine directly; this script only
   handles the drop zones, the summary after a file is chosen, the dates and pills, History and the record browser.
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

/* ---- dates and pills ---- */
function updated(card,value){
 const d=dayOf(value),pill=$(card).querySelector('[data-pill]');
 setText($(card).querySelector('[data-date]'),d?fmt(value):'never');
 const fresh=!!d&&Math.round((dayOf(today())-d)/86400000)<=7;
 setText(pill,fresh?'Up to date':'Update due');
 pill.classList.toggle('good',fresh);pill.classList.toggle('warn',!fresh);
}
function lastVisitImport(){
 const s=((db.database&&db.database.sources)||[]).find(x=>x.dataset==='reports');
 if(s)return s.recordedAt;
 return (db.reports||[]).filter(r=>r.type==='clubVisit').map(r=>r.date||'').sort().pop()||'';
}
function lastReportDate(){
 let out='';
 ['members','officers'].forEach(t=>{try{const r=JSON.parse(localStorage.getItem('hdgV705LastReport_'+t)||'null');if(r&&r.date&&r.date>out)out=r.date;}catch(_){}});
 return out;
}
function metaPart(id,value){const el=$(id);el.hidden=!value;setText(el.querySelector('span'),fmt(value));}
let historySig='';
function status(){
 if(typeof db==='undefined'||!db)return;
 if(typeof renderDataHubStatus==='function')renderDataHubStatus();
 updated('dhMembers',((db.membershipImports||[])[0]||{}).date);
 updated('dhOfficers',((db.officerImports||[])[0]||{}).date);
 updated('dhVisits',lastVisitImport());
 const sync=(db.ui&&db.ui.tiDashboardSync)||{};
 metaPart('dhMetaDash',sync.sourceDate||sync.importedAt);
 metaPart('dhMetaReport',lastReportDate());
 const meta=(db.database&&db.database.meta)||{};
 setText($('dhBackupDate'),'Everything, including agendas and images. Last backup: '+(fmt(meta.lastFullBackupAt)||'never')+'.');
 const sources=(db.database&&db.database.sources)||[];
 const sig=sources.length+'|'+((sources[0]||{}).id||'')+'|'+((db.membershipImports||[])[0]||{}).id+'|'+((db.officerImports||[])[0]||{}).id;
 if(sig!==historySig||!$('dataUpdateHistory').firstElementChild){historySig=sig;renderDataUpdateHistory();}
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
