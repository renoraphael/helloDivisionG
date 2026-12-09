/* v704: Database & Imports > Maintenance > Details. Compact stat chips, plain wording, nothing clipped, and the Database
   Explorer gets a search box, a sticky header in its own scroll area, right-aligned numbers, a plain count line, and club
   numbers shown without leading zeros (display only; stored data is not touched). */
(function(){
'use strict';
if(window.__hdgV704b)return;window.__hdgV704b=true;
const $=id=>document.getElementById(id);
const NOUN={clubs:'clubs',memberships:'memberships',exco:'officers',areas:'areas',tlis:'training sessions',contests:'contests',contestResults:'contest results',prospects:'potential clubs',reports:'visit reports',leadershipTeams:'leadership teams',specialMeetings:'meetings',agendaRecords:'agendas',district87Clubs:'District 87 clubs',district87Profiles:'club profiles'};
const CLUBNO=/^(number|club number|club no\.?|club #|club no)$/i;

/* plain words for the browser storage tiles */
function words(){
 const b=$('storageHealthBackend');
 if(b){const k=b.previousElementSibling;if(k&&k.textContent.trim()!=='Saved in')k.textContent='Saved in';if(/^IndexedDB$/i.test(b.textContent.trim()))b.textContent='This browser';}
 document.querySelectorAll('#dbControlStats .db-control-stat').forEach(s=>{
  const l=s.querySelector('span'),v=s.querySelector('strong');
  if(l&&l.textContent.trim()==='Storage'){l.textContent='Saved in';if(v&&/^IndexedDB$/i.test(v.textContent.trim()))v.textContent='This browser';}
 });
}

/* the Database Explorer */
function explorer(){
 const det=document.querySelector('#v699MaintDetails details.database-explorer')||document.querySelector('details.database-explorer');
 if(!det)return;
 const tool=det.querySelector('.database-explorer-toolbar'),host=$('databaseExplorerTable'),sel=$('databaseExplorerDataset'),meta=$('databaseExplorerMeta');
 if(!tool||!host||!sel)return;
 if(!tool.dataset.v704){
  tool.dataset.v704='1';tool.classList.add('v704-tool');
  const s=document.createElement('input');s.type='search';s.className='v704-search';s.placeholder='Search this table';s.setAttribute('aria-label','Search this table');
  const c=document.createElement('span');c.className='v704-count';
  tool.appendChild(s);tool.appendChild(c);
  if(meta)meta.classList.add('v704-gone');
  s.addEventListener('input',apply);sel.addEventListener('change',()=>{s.value='';setTimeout(apply,0);});
 }
 apply();
}
function apply(){
 const host=$('databaseExplorerTable'),sel=$('databaseExplorerDataset');if(!host||!sel)return;
 const tbl=host.querySelector('table');if(!tbl)return;
 const head=[...tbl.querySelectorAll('thead th')].map(th=>th.textContent.trim());
 const clubCols=head.map((h,i)=>CLUBNO.test(h)?i:-1).filter(i=>i>=0);
 const rows=[...tbl.querySelectorAll('tbody tr')];
 const q=((document.querySelector('.v704-search')||{}).value||'').trim().toLowerCase();
 let shown=0;
 rows.forEach(tr=>{
  const tds=[...tr.children];
  tds.forEach((td,i)=>{
   if(clubCols.includes(i)){
    const t=td.textContent.trim();
    if(/^0+\d{4,}$/.test(t)&&td.children.length===0)td.textContent=t.replace(/^0+/,'');
   }
   const num=td.children.length===0&&/^[\d.,]+%?$/.test(td.textContent.trim());
   td.classList.toggle('v704-num',num);
  });
  const hit=!q||tr.textContent.toLowerCase().includes(q);
  if(tr.hidden===hit)tr.hidden=!hit;
  if(hit)shown++;
 });
 tbl.querySelectorAll('thead th').forEach((th,i)=>{
  const col=rows.length&&rows.every(r=>!r.children[i]||r.children[i].classList.contains('v704-num')||!r.children[i].textContent.trim());
  th.classList.toggle('v704-num',!!col);
 });
 const noun=NOUN[sel.value]||(sel.options[sel.selectedIndex]||{text:'records'}).text.toLowerCase();
 const total=rows.length,c=document.querySelector('.v704-count');
 if(c){const t=q?`${shown} of ${total} ${noun}`:`${total} ${total===1?noun.replace(/s$/,''):noun}`;if(c.textContent!==t)c.textContent=t;}
}
function run(){
 try{words();explorer();}catch(e){console.error('v704',e);}
}
function boot(){
 run();
 const hub=$('data-hub');
 if(hub&&!hub._v704){hub._v704=true;let t=0;new MutationObserver(()=>{clearTimeout(t);t=setTimeout(run,60);}).observe(hub,{childList:true,subtree:true,characterData:true});}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
window.addEventListener('hashchange',()=>setTimeout(boot,0));
})();
