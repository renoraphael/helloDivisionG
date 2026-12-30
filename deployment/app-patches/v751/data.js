<script id="v750-data">
/* v750: behaviour of the rebuilt Data screen. The markup is static and calls the engine directly; this script only
   handles the drop zones, the summary after a file is chosen, the three stat tiles, the panels they open, History and the
   record browser. No import, export or storage logic lives here: the figures are read from the saved data as it is. */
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
/* More options: a choice between two shows both, and an unused column reads muted. The engine's selects hold the values. */
function options(){
 hub.querySelectorAll('[data-seg]').forEach(seg=>{const v=$(seg.dataset.seg).value;seg.querySelectorAll('[data-v]').forEach(b=>{const on=String(b.dataset.v===v);if(b.getAttribute('aria-checked')!==on){b.setAttribute('aria-checked',on);b.tabIndex=on==='true'?0:-1;}});});
 hub.querySelectorAll('.dh-map select').forEach(x=>x.classList.toggle('dh-unused',!x.value));
}
hub.addEventListener('click',e=>{const b=e.target.closest('[data-seg] [data-v]');if(!b)return;const x=$(b.closest('[data-seg]').dataset.seg);x.value=b.dataset.v;x.dispatchEvent(new Event('change',{bubbles:true}));options();});
hub.addEventListener('keydown',e=>{const b=e.target.closest('[data-seg] [data-v]');if(!b||!/^Arrow/.test(e.key))return;e.preventDefault();const o=[...b.parentNode.children].find(c=>c!==b);o.click();o.focus();});
$('dhMemChange').addEventListener('click',()=>{$('dhMemMore').open=true;options();const b=hub.querySelector('[data-seg="membershipSyncMode"] [aria-checked="true"]');b.scrollIntoView({block:'center'});b.focus();});

/* ---- one panel open at a time, below the tiles ---- */
let openId='';
function panel(id){
 openId=id||'';
 hub.querySelectorAll('[data-panel]').forEach(p=>{p.hidden=p.id!==openId;});
 hub.querySelectorAll('[data-open]').forEach(btn=>{
  const on=btn.dataset.open===openId;btn.setAttribute('aria-expanded',String(on));
  const tile=btn.closest('.dh-stat');if(tile)tile.classList.toggle('dh-open',on);
 });
}
window.hdgDataOpen=panel;
hub.addEventListener('click',e=>{
 const open=e.target.closest('[data-open]'),close=e.target.closest('[data-close]');
 if(open){
  panel(openId===open.dataset.open?'':open.dataset.open);
  if(openId)$(openId).scrollIntoView({behavior:'smooth',block:'nearest'});
 }else if(close){
  const was=openId;panel('');
  const btn=hub.querySelector('[data-open="'+was+'"]');if(btn)btn.focus();
 }
});
/* a file chosen or dropped anywhere opens its own panel */
const PANEL={membershipFile:'dhMembers',officerFile:'dhOfficers',adVisitEmailInput:'dhVisits'};
document.addEventListener('change',e=>{const t=e.target;if(t&&PANEL[t.id]&&t.files&&t.files.length)panel(PANEL[t.id]);},true);

/* ---- stat tiles and the summary line ---- */
/* days since the last import: up to upToDate is green, up to checkSoon is yellow, later or never is red */
const FRESH={upToDate:31,checkSoon:62};
const days=d=>Math.round((dayOf(today())-d)/86400000);
function age(n){
 if(n<=0)return 'today';if(n===1)return 'yesterday';if(n<31)return n+' days ago';
 if(n<365){const m=Math.round(n/30);return m+(m===1?' month ago':' months ago');}
 const y=Math.round(n/365);return y+(y===1?' year ago':' years ago');
}
const level=n=>n==null?'bad':n<=FRESH.upToDate?'good':n<=FRESH.checkSoon?'soon':'bad';
const WORD={good:'Up to date',soon:'Check soon',bad:'Needs update'};
const RANK={good:0,soon:1,bad:2};
const imports=key=>db[key]||[];
function lastVisitImport(){
 const logged=((db.database&&db.database.sources)||[]).filter(s=>s.dataset==='reports').map(s=>s.recordedAt||'').sort().pop();
 /* the source log is capped, so an old import can drop off it: the newest report date stands in */
 return logged||(db.reports||[]).filter(r=>r.type==='clubVisit').map(r=>r.date||'').sort().pop()||'';
}
const bare=v=>String(v||'').replace(/\D/g,'').replace(/^0+/,'');
function officerRoles(){
 const clubs=db.clubs||[],ours=new Set(clubs.map(c=>bare(c.number))),held=new Set();
 (db.officerRecords||[]).forEach(o=>{
  const rank=excoPositionRank(o.role),club=bare(o.clubNumber);
  if(rank<=7&&ours.has(club)&&String(o.name||'').trim()&&!officerIsPast(o)&&!excoNameIsRolePlaceholderV365(o))held.add(club+'|'+rank);
 });
 return {filled:held.size,expected:clubs.length*7};
}
/* the change report kept on this device, only when it belongs to the newest import of that list */
function report(type){
 const last=imports(type==='members'?'membershipImports':'officerImports')[0];
 if(!last)return null;
 try{
  const r=JSON.parse(localStorage.getItem('hdgV705LastReport_'+type));
  return r&&r.counts&&r.date===last.date&&(r.file||'')===(last.source||'')?r:null;
 }catch(_){return null;}
}
function tile(kind,n,of,when,change,after){
 const el=hub.querySelector('[data-stat="'+kind+'"]'),d=dayOf(when),old=d?days(d):null,lv=level(old);
 const pill=el.querySelector('.dh-fresh');
 ['good','soon','bad'].forEach(x=>pill.classList.toggle('s-'+x,x===lv));
 setText(el.querySelector('[data-fresh]'),old==null?'Not imported yet':WORD[lv]);
 setText(el.querySelector('[data-n]'),String(n));
 setText(el.querySelector('[data-of]'),of);
 const c=el.querySelector('[data-change]');c.hidden=change==null;setText(c,change||'');
 setText(el.querySelector('[data-when]'),old==null?'':change==null?'Last import '+age(old):(after||'· ')+age(old));
 return lv;
}
function stats(){
 const clubs=db.clubs||[],records=db.memberRecords||[],active=records.filter(m=>m.active!==false).length,roles=officerRoles();
 const covered=clubs.filter(c=>clubVisitReport(c,1)||clubVisitReport(c,2)).length;
 const when=[(imports('membershipImports')[0]||{}).date,(imports('officerImports')[0]||{}).date,lastVisitImport()];
 const fresh=report('members');
 const levels=[
  tile('members',active,'/ '+records.length,when[0],fresh?'+'+(fresh.counts.new||0):null,'since last import · '),
  tile('officers',roles.filled,'/ '+roles.expected+' roles',when[1],(roles.expected-roles.filled)+' empty'),
  tile('visits',covered,'/ '+count(clubs.length,'club'),when[2],(clubs.length-covered)+' due')
 ];
 const worst=levels.reduce((a,b)=>RANK[b]>RANK[a]?b:a,'good');
 const line=$('dhSummary'),latest=when.map(dayOf).filter(Boolean).sort((a,b)=>b-a)[0];
 ['good','soon','bad'].forEach(x=>line.classList.toggle('s-'+x,x===worst));
 setText(line.querySelector('span'),[count(clubs.length,'club'),count(active,'member'),count(roles.filled,'officer role'),latest?'last import '+age(days(latest)):'no import yet'].join(' · '));
}

/* ---- History: the last five log entries ---- */
const ICON={members:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c2.9.3 5 2.6 5 5.8"/>',
 officers:'<rect x="5" y="3" width="14" height="18" rx="3"/><circle cx="12" cy="11" r="2.4"/><path d="M8.5 18c.6-1.8 1.9-2.7 3.5-2.7s2.9.9 3.5 2.7M10 6.5h4"/>',
 visits:'<rect x="5" y="5" width="14" height="16" rx="2"/><rect x="9" y="3" width="6" height="4" rx="1.5"/><path d="M9 12h6M9 16h6"/>',
 dashboard:'<path d="M20 11a8 8 0 0 0-14.6-4.5M4 4v3h3M4 13a8 8 0 0 0 14.6 4.5M20 20v-3h-3"/>',
 data:'<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>'};
const KIND={Membership:['members','Members imported'],Exco:['officers','Officers imported'],'AD Visits':['visits','Visit reports imported'],'TI Dashboard':['dashboard','Dashboard updated']};
const SAY={members:[['new','new'],['lapsed','lapsed'],['left','left the file'],['renewed','renewed'],['moved','moved club'],['details','details changed']],
 officers:[['new','new'],['left','left office'],['changed','role changed'],['vacant','now vacant']]};
const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function stamp(v){
 const d=dayOf(v);if(!d)return '';
 const n=days(d),t=new Date(v);
 if(n===0)return /T(?!00:00)/.test(String(v))?'Today '+String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0'):'Today';
 if(n===1)return 'Yesterday';
 return d.getDate()+' '+MON[d.getMonth()]+(d.getFullYear()===new Date().getFullYear()?'':' '+d.getFullYear());
}
const HISTORY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8v4l2 2"/><path d="M3.05 11a9 9 0 1 1 .5 4M3 20v-5h5"/></svg>';
/* a history row with a report is one target */
$('dataUpdateHistory').addEventListener('click',e=>{if(e.target.closest('button'))return;const row=e.target.closest('.dh-hrow'),b=row&&row.querySelector('button');if(b)b.click();});
let drawn='';
function history(){
 const used={};
 const html=dataUpdateHistoryRows().slice(0,5).map(r=>{
  const [type,title]=KIND[r.kind]||['data',r.title];
  let line=r.detail||'',button='';
  if((type==='members'||type==='officers')&&!used[type]){
   const rep=report(type);
   if(rep&&String(r.sourceDate||r.when).slice(0,10)===rep.date){
    used[type]=true;
    line=SAY[type].filter(([k])=>rep.counts[k]).map(([k,w])=>rep.counts[k]+' '+w).join(' · ')||'No changes';
    button='<button type="button" class="ds-btn ds-s ds-ico v705-link" data-t="'+type+'" aria-label="What changed">'+HISTORY+'</button>';
   }
  }
  return '<div class="dh-hrow"><span class="ds-tile dh-small'+(type==='data'?'':' t-'+type)+'"><svg viewBox="0 0 24 24" aria-hidden="true">'+ICON[type]+'</svg></span>'
   +'<b>'+esc(title)+'</b><p>'+esc(line)+'</p><time>'+esc(stamp(r.when||r.sourceDate))+'</time>'+button+'</div>';
 }).join('')||'<p class="ds-sub">Nothing imported yet.</p>';
 const host=$('dataUpdateHistory');
 if(html!==drawn||!host.firstElementChild){drawn=html;host.innerHTML=html;}
}
window.renderDataUpdateHistory=history;   /* same log (dataUpdateHistoryRows), drawn as the new rows */

function status(){
 if(typeof db==='undefined'||!db)return;
 if(typeof renderDataHubStatus==='function')renderDataHubStatus();
 stats();history();
 const saved=$('storageHealthSaved').textContent.trim();
 setText($('dhStorageSub'),saved&&saved!=='—'?'Last saved '+saved:'Safety copy, space used and data checks');
 const meta=(db.database&&db.database.meta)||{};
 setText($('dhBackupDate'),'Everything · last '+(fmt(meta.lastFullBackupAt)||'never'));
}

/* ---- record browser: search, numbers to the right, club numbers without leading zeros (display only) ---- */
const CLUBNO=/^(number|club number|club no\.?|club #)$/i;
/* Long lists are rows that open when tapped, a page at a time. */
const PAGE=20,CHEV='<svg class="dh-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
function rowButton(title,sub,value){
 const b=el('button','dh-rowbtn'),t=el('span','dh-do-t');b.type='button';b.setAttribute('aria-expanded','false');
 t.appendChild(el('b','',title));if(sub)t.appendChild(el('small','',sub));
 b.appendChild(t);b.appendChild(el('span','dh-val',value||''));b.insertAdjacentHTML('beforeend',CHEV);return b;
}
function more(host,left,onMore){
 if(left<=0)return;
 const b=el('button','dh-more','Show more · '+left+' left');b.type='button';b.addEventListener('click',onMore);host.appendChild(b);
}

/* browse records: drawn from the engine's own rows, so search covers every record */
const LABEL=k=>{const t=k.replace(/([A-Z])/g,' $1').replace(/(\d+)/g,' $1').toLowerCase().trim();
 return (t.charAt(0).toUpperCase()+t.slice(1)).replace(/\bdcp\b/i,'DCP').replace(/\btli\b/i,'TLI').replace(/\bid\b/i,'ID');};
const cell=(row,k)=>{let v=row&&row[k];if(typeof v==='boolean')v=v?'Yes':'No';if(v===null||v===undefined)return '';
 if(Array.isArray(v))v=v.join(', ');v=String(v).trim();if(CLUBNO.test(LABEL(k))||k==='number')v=/^0+\d{4,}$/.test(v)?v.replace(/^0+/,''):v;return v==='—'?'':v;};
let shownRecords=PAGE;
function explorer(){
 const host=$('databaseExplorerTable'),dataset=$('databaseExplorerDataset').value||'clubs';
 if(!db.database)return;
 const cols=explorerColumns(dataset),q=$('dhExploreSearch').value.trim().toLowerCase();
 const titleKey=['name','title','clubName','code'].find(k=>cols.includes(k))||cols[0];
 const all=databaseExplorerRows(dataset),rows=q?all.filter(r=>cols.some(k=>cell(r,k).toLowerCase().includes(q))):all;
 host.textContent='';
 rows.slice(0,shownRecords).forEach(row=>{
  const item=el('div','dh-item');
  const sub=cols.filter(k=>k!==titleKey&&!/Id$|^active$/.test(k)).map(k=>cell(row,k)).filter(v=>v&&v!=='Yes'&&v!=='No').slice(0,3).join(' · ');
  const btn=rowButton(cell(row,titleKey)||'—',sub),detail=el('dl','dh-detail');detail.hidden=true;
  cols.filter(k=>k!==titleKey).forEach(k=>{const v=cell(row,k);if(!v)return;const d=el('div');d.appendChild(el('dt','',k==='number'?'Club number':LABEL(k)));d.appendChild(el('dd','',v));detail.appendChild(d);});
  btn.addEventListener('click',()=>{detail.hidden=!detail.hidden;btn.setAttribute('aria-expanded',String(!detail.hidden));});
  item.appendChild(btn);item.appendChild(detail);host.appendChild(item);
 });
 if(!rows.length)host.appendChild(el('p','ds-sub',q?'Nothing matches.':'No records in this table.'));
 more(host,rows.length-shownRecords,()=>{shownRecords+=PAGE;explorer();});
 setText($('databaseExplorerMeta'),rows.length+(rows.length===1?' record':' records'));
}
window.renderDatabaseExplorer=explorer;
$('dhExploreSearch').addEventListener('input',()=>{shownRecords=PAGE;explorer();});
$('databaseExplorerDataset').addEventListener('change',()=>{$('dhExploreSearch').value='';shownRecords=PAGE;explorer();});

const ICHECK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5L20 7"/></svg>';
const ITRASH='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>';
/* deleting always asks first and says what goes (runs before the engine's own handler) */
$('memberAliasManagerTable').addEventListener('click',e=>{const b=e.target.closest('[data-alias-clear-key]');if(b&&!confirm('Clear the nicknames of '+(b.dataset.who||'this member')+'?'))e.stopPropagation();},true);

/* names: the engine's table, one closed row per person; its inputs and Save stay the engine's */
let shownNames=PAGE;
function names(){
 const host=$('memberAliasManagerTable'),rows=[...host.querySelectorAll('tbody tr')];
 rows.forEach((tr,i)=>{
  const c=tr.children;if(c.length<6||tr.querySelector('.dh-rowbtn'))return;
  tr.hidden=i>=shownNames;
  const who=(c[0].textContent||'').trim(),club=c[2].textContent.trim();
  const zh=c[1].querySelector('input'),nick=c[4].querySelector('input');
  const btn=rowButton(who,club==='—'?'':club,[zh&&zh.value,nick&&nick.value].filter(Boolean).join(' · '));
  c[0].textContent='';c[0].appendChild(btn);
  btn.addEventListener('click',()=>{const open=tr.classList.toggle('dh-open');btn.setAttribute('aria-expanded',String(open));if(open&&nick)nick.focus({preventScroll:true});});
  if(zh){zh.setAttribute('aria-label','Chinese name for '+who);zh.placeholder='Chinese name 中文名';}
  if(nick){nick.setAttribute('aria-label','Nicknames for '+who);nick.placeholder='Nicknames, separated by commas';}
  const save=tr.querySelector('[data-alias-save-key]');
  if(save){save.className='ds-btn ds-s ds-pri';save.innerHTML='<span class="ds-bub">'+ICHECK+'</span>Save';}
  const clear=tr.querySelector('[data-alias-clear-key]');
  if(clear){clear.hidden=!(nick&&nick.value);clear.className='ds-btn ds-s ds-ico ds-danger';clear.innerHTML=ITRASH;clear.dataset.who=who;clear.setAttribute('aria-label','Clear nicknames');}
 });
 const old=host.querySelector('.dh-more');if(old)old.remove();
 more(host,rows.length-shownNames,()=>{shownNames+=PAGE;rows.forEach((tr,i)=>tr.hidden=i>=shownNames);names();});
}
const renderNames=window.renderMemberAliasManagerTable;
window.renderMemberAliasManagerTable=function(){const r=renderNames.apply(this,arguments);names();return r;};
/* Save shows only on a row that has been edited */
$('memberAliasManagerTable').addEventListener('input',e=>{const tr=e.target.closest('tr');if(tr)tr.classList.add('dh-dirty');});
$('memberAliasScope').addEventListener('change',()=>{shownNames=PAGE;});
/* searching looks through every member, so a name can be added to anyone */
let scopeBefore=null;
$('memberAliasSearch').addEventListener('input',()=>{
 const scope=$('memberAliasScope'),q=$('memberAliasSearch').value.trim();shownNames=PAGE;
 if(q&&scope.value!=='all'){scopeBefore=scope.value;scope.value='all';}
 else if(!q&&scopeBefore){scope.value=scopeBefore;scopeBefore=null;}
 renderMemberAliasManagerTable();options();
});

/* ---- Advanced: draw its lists when it is opened ---- */
function advanced(){
 if(!$('dhAdvanced').open)return;
 try{renderMemberAliasManager();renderTiSyncStatus();renderDatabaseExplorer();verifyDurableStorageHealth(false);}catch(e){console.error('v750',e);}
}
$('dhAdvanced').addEventListener('toggle',advanced);
const openExplorer=window.openDatabaseExplorerV316;
if(typeof openExplorer==='function')window.openDatabaseExplorerV316=function(){$('dhAdvanced').open=true;hub.querySelector('.database-explorer').open=true;return openExplorer.apply(this,arguments);};

/* ---- run while the screen is shown ---- */
function tick(){
 if(hub.hidden||document.hidden)return;
 try{hub.querySelectorAll('.dh-file').forEach(fileRow);members();officers();options();status();}catch(e){console.error('v750',e);}
}
setInterval(tick,600);
document.addEventListener('change',e=>{const id=(e.target&&e.target.id)||'';if(/^(membershipFile|membershipSyncMode|membershipSheet|membershipImportDate|officerFile|officerSheet|officerImportDate)$|^map/.test(id))setTimeout(tick,150);});
window.addEventListener('hashchange',()=>setTimeout(tick,0));
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(tick,0));else setTimeout(tick,0);
})();
</script>
