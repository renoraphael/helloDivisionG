/* v703 (owner request 9 December 2026): the import cards opened from Database & Imports feel modern and consistent.
   Compact stepper, a drop zone in place of the browser's raw file field, a sheet choice that only appears when there is
   more than one sheet, a two-way switch for "members missing from the file", and the list date only once a file is chosen.
   The real file inputs, selects and buttons stay in the page; this only moves, hides and drives them (no import logic changes). */
(function(){
'use strict';
if(window.__hdgV703)return;window.__hdgV703=true;
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ICON={
 up:'<path d="M12 16V5M7.5 9.5L12 5l4.5 4.5M5 15v3.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V15"/>',
 file:'<path d="M7 3h7l4 4v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v4h4M9 13h6M9 17h6"/>',
 mail:'<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/>'};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const niceDate=v=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(v||'');return m?(+m[3])+' '+MON[+m[2]-1]+' '+m[1]:'';};
const size=n=>n<1024?n+' B':n<1048576?Math.round(n/1024)+' KB':(n/1048576).toFixed(1)+' MB';
const fire=(el,t)=>el.dispatchEvent(new Event(t,{bubbles:true}));

/* one drop zone + file row for a real file input */
function dropFor(input,cfg){
 if(input.dataset.v703)return null;input.dataset.v703='1';input.classList.add('v703-input');
 const w=document.createElement('div');w.className='v703-dz-wrap';
 w.innerHTML=`<div class="v703-dz" role="button" tabindex="0"><i class="v703-ic">${svg(cfg.icon||'up')}</i><div class="v703-dz-t"><b>${esc(cfg.title)}</b><span><u>or choose ${cfg.multiple?'files':'a file'}</u></span><small>${esc(cfg.hint)}</small></div></div>
 <div class="v703-file" hidden><i class="v703-ic">${svg('file')}</i><div class="v703-file-t"><b></b><small></small></div><button type="button" class="v703-replace">Replace</button></div>`;
 const dz=w.querySelector('.v703-dz'),row=w.querySelector('.v703-file');
 const pick=()=>input.click();
 dz.addEventListener('click',pick);
 dz.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick();}});
 row.querySelector('.v703-replace').addEventListener('click',pick);
 ['dragenter','dragover'].forEach(t=>dz.addEventListener(t,e=>{e.preventDefault();dz.classList.add('over');}));
 ['dragleave','dragend'].forEach(t=>dz.addEventListener(t,()=>dz.classList.remove('over')));
 dz.addEventListener('drop',e=>{
  e.preventDefault();dz.classList.remove('over');
  const fl=e.dataTransfer&&e.dataTransfer.files;if(!fl||!fl.length)return;
  const ok=(input.accept||'').split(',').map(s=>s.trim().toLowerCase()).filter(s=>s.startsWith('.'));
  const good=[...fl].filter(f=>!ok.length||ok.some(x=>f.name.toLowerCase().endsWith(x)));
  if(!good.length){dz.classList.add('bad');dz.querySelector('small').textContent='That file type is not supported. '+cfg.hint;setTimeout(()=>{dz.classList.remove('bad');dz.querySelector('small').textContent=cfg.hint;},3500);return;}
  const dt=new DataTransfer();(cfg.multiple?good:[good[0]]).forEach(f=>dt.items.add(f));
  input.files=dt.files;fire(input,'change');
 });
 const sync=()=>{
  const fl=input.files,has=!!(fl&&fl.length);
  w.classList.toggle('has-file',has);dz.hidden=has&&!cfg.multiple;row.hidden=!(has&&!cfg.multiple);
  if(has){const f=fl[0];row.querySelector('b').textContent=fl.length>1?fl.length+' files':f.name;row.querySelector('small').textContent=fl.length>1?'':size(f.size);}
  if(cfg.onSync)cfg.onSync(has);
  return has;
 };
 input.addEventListener('change',()=>setTimeout(sync,0));
 w._sync=sync;return w;
}

/* members / officers cards */
function listCard(o){
 const file=$(o.file);if(!file||file.dataset.v703)return;
 const card=file.closest('.card');if(!card)return;
 const fileField=file.closest('.field'),grid=fileField.parentElement;
 const sheetSel=$(o.sheet),sheetField=sheetSel&&sheetSel.closest('.field');
 card.classList.add('v703-card');
 const lab=fileField.querySelector(':scope>label');if(lab)lab.classList.add('v703-gone');
 const w=dropFor(file,{title:o.title,hint:'CSV or Excel from Toastmasters',onSync:has=>refresh(has)});
 fileField.insertBefore(w,file);fileField.classList.add('v703-filefield');
 /* the missing-members switch (members only) */
 let seg=null,segField=null;
 if(o.mode&&$(o.mode)){
  const sel=$(o.mode);segField=sel.closest('.field');
  seg=document.createElement('div');seg.className='field v703-segwrap';seg.hidden=true;
  seg.innerHTML=`<label>Members missing from the file</label><div class="v703-seg" role="group">${[...sel.options].map(op=>`<button type="button" data-v="${esc(op.value)}">${esc(op.text)}</button>`).join('')}</div><p class="v703-hint"></p>`;
  segField.classList.add('v703-gone');segField.parentElement.insertBefore(seg,segField);
  const hints={snapshot:'Members who are not in the file will be marked inactive.',update:'Members who are not in the file stay as they are.'};
  const upd=()=>{seg.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.v===sel.value));seg.querySelector('.v703-hint').textContent=hints[sel.value]||'';};
  seg.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{sel.value=b.dataset.v;fire(sel,'change');upd();}));
  sel.addEventListener('change',upd);upd();seg._upd=upd;
 }
 /* the list date (officers): only once a file is chosen */
 let dateField=null,dsum=null,changing=false;
 if(o.date&&$(o.date)){
  const di=$(o.date);dateField=di.closest('.field');
  dsum=document.createElement('div');dsum.className='v703-datesum';dsum.hidden=true;
  dsum.innerHTML='<span>Date of the list: <b></b></span><button type="button" class="v703-link">Change</button>';
  dateField.parentElement.insertBefore(dsum,dateField);
  dsum.querySelector('button').addEventListener('click',()=>{changing=true;refresh(true);di.focus();});
 }
 function refresh(has){
  has=has===undefined?w._sync():has;
  if(sheetField){const n=[...sheetSel.options].filter(x=>x.text.trim()&&!/^[—–-]$/.test(x.text.trim())).length;sheetField.classList.toggle('v703-gone',!(has&&n>1));}
  if(seg){seg.hidden=!has;seg._upd();}
  if(dateField){
   const di=$(o.date),v=di.value;
   const lbl=dateField.querySelector('label');if(lbl&&lbl.textContent!=='Date of the list')lbl.textContent='Date of the list';
   if(!has){dateField.classList.add('v703-gone');dsum.hidden=true;changing=false;}
   else if(v&&!changing){dateField.classList.add('v703-gone');dsum.hidden=false;dsum.querySelector('b').textContent=niceDate(v)||v;}
   else{dateField.classList.remove('v703-gone');dsum.hidden=true;}
  }
 }
 [sheetSel,$(o.date)].forEach(e=>e&&e.addEventListener('change',()=>setTimeout(refresh,0)));
 if(sheetSel)new MutationObserver(()=>refresh()).observe(sheetSel,{childList:true});
 setInterval(()=>refresh(),700);
 w._sync();refresh();
}

/* daily dashboard: a drop zone in place of the Upload button, and the same stepper */
function dashCard(){
 const input=$('hubDashboardCsv');if(!input||input.dataset.v703)return;
 const card=input.closest('.ti-sync-card');if(!card)return;
 card.classList.add('v703-card');
 const btn=input.closest('label.btn');if(btn)btn.classList.add('v703-gone');
 const w=dropFor(input,{title:'Drop the dashboard CSV here',hint:'CSV from the Toastmasters dashboard'});
 const actions=card.querySelector('.ti-sync-actions');actions.parentElement.insertBefore(w,actions);
 const panel=card.parentElement;
 if(panel&&panel.classList.contains('v699-panel')&&!panel.querySelector(':scope>.v699-steps')){
  const ol=document.createElement('ol');ol.className='v699-steps';
  ol.innerHTML=['Choose','Check','Preview','Confirm'].map((s,i)=>`<li data-s="${i}"><i>${i+1}</i>${s}</li>`).join('');
  panel.insertBefore(ol,card);
  const ip=$('tiSyncImportPanel'),pv=$('tiSyncPreview'),last=$('tiSyncLastImport'),base=last?last.textContent:'';
  const upd=()=>{
   const done=last&&last.textContent!==base;
   const a=done?4:(pv&&pv.textContent.trim())?2:(ip&&ip.classList.contains('show'))?1:0;
   ol.querySelectorAll('li').forEach((li,i)=>{li.classList.toggle('on',i===a);li.classList.toggle('done',i<a);});
  };
  [ip,pv,last].forEach(e=>e&&new MutationObserver(upd).observe(e,{attributes:true,childList:true,characterData:true,subtree:true}));
  input.addEventListener('change',()=>setTimeout(upd,60));upd();
 }
}

/* visit reports: the same drop zone for the visit emails */
function visitCard(){
 const input=$('adVisitEmailInput');if(!input||input.dataset.v703)return;
 const sum=$('dataHubVisitImportSummary');const card=sum&&sum.closest('.card');if(!card||!card.closest('#v699'))return;
 card.classList.add('v703-card');
 const btn=card.querySelector('button[onclick*="adVisitEmailInput"]');if(btn)btn.classList.add('v703-gone');
 const w=dropFor(input,{title:'Drop visit report emails here',hint:'Emails (.eml) from Area Directors',multiple:true,icon:'mail'});
 const row=card.querySelector('.flex');row.parentElement.insertBefore(w,row);
}

function labels(){
 document.querySelectorAll('#v699 .v699-steps li').forEach(li=>{
  [...li.childNodes].forEach(n=>{if(n.nodeType===3&&n.textContent.trim()){const sp=document.createElement('span');sp.className='v703-lb';sp.textContent=n.textContent.trim();n.replaceWith(sp);}});
 });
}
function run(){
 try{
  labels();
  listCard({file:'membershipFile',sheet:'membershipSheet',mode:'membershipSyncMode',title:'Drop the Members list file here'});
  listCard({file:'officerFile',sheet:'officerSheet',date:'officerImportDate',title:'Drop the Officers list file here'});
  dashCard();visitCard();
 }catch(e){console.error('v703',e);}
}
function boot(){
 run();
 const hub=$('data-hub');if(hub&&!hub._v703){hub._v703=true;let t=0;new MutationObserver(()=>{clearTimeout(t);t=setTimeout(run,60);}).observe(hub,{childList:true,subtree:true});}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
window.addEventListener('hashchange',()=>setTimeout(boot,0));
})();
