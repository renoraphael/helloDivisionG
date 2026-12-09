/* v706: (1) drop a file anywhere in the leader app and it is routed to the matching import card; (2) the first-time
   (onboarding) importers also produce the v705 "What changed" report. Dropped files are only handed to the existing file
   inputs (DataTransfer + change event), so the normal Check / Preview runs and nothing imports until the user confirms.
   Backups are never restored automatically. In the member / community apps nothing is routed, but the browser is still
   stopped from opening a dropped file and losing the page. */
(function(){
'use strict';
if(window.__hdgV706)return;window.__hdgV706=true;
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const gated=()=>{const p=document.querySelector('input[type=password]');return !!(p&&p.offsetParent!==null);};   /* sign-in screen is showing */
const leader=()=>!window.HDG_MEMBER_V632_DATA&&!gated();
const hasFiles=e=>{const t=e.dataTransfer&&e.dataTransfer.types;return !!t&&[...t].indexOf('Files')>=0;};
const ICON='<path d="M12 16V5M7.5 9.5L12 5l4.5 4.5M5 15v3.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V15"/>';
const LISTS={
 members:{label:'Members list',key:'members',input:'membershipFile'},
 officers:{label:'Officers list',key:'exco',input:'officerFile'},
 dashboard:{label:'Daily dashboard',key:'sync',input:'hubDashboardCsv'},
 visits:{label:'Visit reports',key:'visits',input:'adVisitEmailInput'}};

/* ---- always: never let the browser open a dropped file ---- */
window.addEventListener('dragover',e=>{if(hasFiles(e)){e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect=leader()?'copy':'none';}},true);
window.addEventListener('drop',e=>{if(hasFiles(e)){const handled=e.defaultPrevented;e.preventDefault();hideOver();if(!handled&&leader()){const fl=[...e.dataTransfer.files];if(fl.length)route(fl);}}},false);
window.addEventListener('dragenter',e=>{if(hasFiles(e)&&leader())showOver();},true);

/* ---- overlay ---- */
let depth=0;
function over(){let o=$('v706Over');if(o)return o;o=document.createElement('div');o.id='v706Over';o.hidden=true;o.setAttribute('aria-hidden','true');
 o.innerHTML=`<div class="v706-over-in"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON}</svg><b>Drop to import</b><span>Members list, Officers list, Daily dashboard or visit reports</span></div>`;document.body.appendChild(o);return o;}
function showOver(){const o=over();o.hidden=false;}
function hideOver(){depth=0;const o=$('v706Over');if(o)o.hidden=true;}
window.addEventListener('dragenter',e=>{if(hasFiles(e))depth++;},true);
window.addEventListener('dragleave',e=>{if(!hasFiles(e))return;depth=Math.max(0,depth-1);if(depth===0||(e.relatedTarget===null&&e.clientX<=0&&e.clientY<=0))hideOver();},true);
window.addEventListener('dragover',e=>{const o=$('v706Over');if(!o||o.hidden||!hasFiles(e))return;const t=e.target&&e.target.closest&&e.target.closest('.v703-dz');o.classList.toggle('v706-quiet',!!t);},true);
window.addEventListener('dragend',hideOver,true);
window.addEventListener('blur',hideOver);

/* ---- detect the type ---- */
async function sniff(file){
 const n=file.name.toLowerCase();
 if(/\.json$/.test(n))return 'backup';
 if(/\.eml$/.test(n))return 'visits';
 let head='';
 if(/\.(csv|txt)$/.test(n)||!/\.[a-z0-9]+$/.test(n)){try{head=await file.slice(0,4096).text();}catch(e){head='';}}
 const first=(head.split(/\r?\n/)[0]||'').toLowerCase();
 const has=re=>re.test(first);
 if(/officer/.test(n)||(has(/\boffice\b|\bposition\b/)&&has(/term (begin|start)|club (id|number)/)))return 'officers';
 if(/member(ship)?[-_ ]?list|membership/.test(n)||(has(/member id/)&&has(/membership end|paid (until|through)|renew/)))return 'members';
 if(/dashboard|performance|goals/.test(n)||(has(/club (number|no|id)|club name/)&&has(/members|goals|area/)&&!has(/member id|office/)))return 'dashboard';
 return 'unknown';
}

/* ---- go to the card and hand over the file ---- */
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function toHub(){
 if(location.hash!=='#data-hub')location.hash='#data-hub';
 for(let i=0;i<60;i++){const h=$('data-hub');if(h&&h.offsetParent!==null&&document.querySelector('#v699Tiles .v699-tile'))return true;await sleep(50);}
 return !!$('data-hub');
}
async function give(type,files){
 const L=LISTS[type],ok=await toHub();if(!ok)return false;
 const tile=document.querySelector(`#v699Tiles .v699-tile[data-key="${L.key}"]`),panel=$('v699p-'+L.key),input=$(L.input);
 if(!input)return false;
 if(panel&&panel.hidden&&tile)tile.click();
 const dt=new DataTransfer();(type==='visits'?files:[files[0]]).forEach(f=>dt.items.add(f));
 input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));
 await sleep(150);
 const target=panel||input;try{target.scrollIntoView({behavior:'smooth',block:'start'});}catch(e){}
 toast(`${L.label}: check the preview, then confirm to import.`);
 return true;
}
async function route(files){
 const kinds=[];
 for(const f of files)kinds.push([f,await sniff(f)]);
 const groups={};kinds.forEach(([f,k])=>{(groups[k]=groups[k]||[]).push(f);});
 if(groups.backup){await toHub();const b=$('v699Backup');if(b)try{b.scrollIntoView({behavior:'smooth',block:'start'});}catch(e){}
  const lab=document.querySelector('label.btn:has(#importFile)');if(lab){lab.classList.add('v706-pulse');setTimeout(()=>lab.classList.remove('v706-pulse'),4000);}
  notice('That is a backup file','A backup replaces everything, so it is never restored automatically. Use “Choose JSON Backup” under Backup & Restore.');}
 for(const k of ['members','officers','dashboard','visits'])if(groups[k])await give(k,groups[k]);
 if(groups.unknown)which(groups.unknown[0]);
}

/* ---- small sheets ---- */
function closeSheet(){const s=$('v706Sheet');if(s)s.remove();document.removeEventListener('keydown',onKey,true);}
function onKey(e){if(e.key==='Escape'){e.stopPropagation();closeSheet();}}
function sheet(html,focusSel){closeSheet();const tq=$('v706Toast');if(tq)tq.classList.remove('on');const s=document.createElement('div');s.id='v706Sheet';s.className='v706-back';s.setAttribute('role','dialog');s.setAttribute('aria-modal','true');
 s.innerHTML=`<div class="v706-sheet">${html}</div>`;s.addEventListener('click',e=>{if(e.target===s)closeSheet();});document.body.appendChild(s);document.addEventListener('keydown',onKey,true);
 const f=focusSel&&s.querySelector(focusSel);if(f)f.focus();return s;}
function notice(title,text){const s=sheet(`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="v706-acts"><button type="button" class="v706-btn v706-pri" data-x>OK</button></div>`,'[data-x]');s.querySelector('[data-x]').onclick=closeSheet;}
function which(file){
 const s=sheet(`<h2>Which list is this?</h2><p class="v706-file">${esc(file.name)}</p><div class="v706-choices">${['members','officers','dashboard'].map(k=>`<button type="button" class="v706-btn" data-k="${k}">${LISTS[k].label}</button>`).join('')}</div><div class="v706-acts"><button type="button" class="v706-btn" data-x>Cancel</button></div>`,'[data-k]');
 s.querySelector('[data-x]').onclick=closeSheet;
 s.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k;closeSheet();give(k,[file]);});
}
let tt=0;
function toast(msg){let t=$('v706Toast');if(!t){t=document.createElement('div');t.id='v706Toast';t.setAttribute('role','status');document.body.appendChild(t);}t.textContent=msg;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),4500);}

/* ---- onboarding importers also produce the change report ---- */
function wrapOnboarding(fn,type,recs,imps){
 const api=window.__hdgV705api,orig=window[fn];if(!api||typeof orig!=='function'||orig._v706)return;
 const w=function(){
  let snap=null,id0=null;
  try{snap=JSON.parse(JSON.stringify(recs()));id0=(imps()[0]||{}).id;}catch(e){snap=null;}
  const r=orig.apply(this,arguments);
  try{
   const imp=imps()[0]||{};
   if(snap&&snap.length&&imp.id&&imp.id!==id0){
    let items=type==='members'?api.memberDiff(snap,recs()):api.officerDiff(snap,recs());
    if(type==='members')items=items.filter(i=>!(i.cat==='details'&&/: phone — →/.test(i.text)));   /* this importer adds phone numbers; not a change worth listing */
    const rep=api.build(type,items,{date:imp.date,file:imp.fileName||imp.source});
    setTimeout(()=>{try{if((imps()[0]||{}).id!==imp.id)return;api.save(rep);api.show(rep);api.links();}catch(e){console.error('v706 report');}},0);
   }
  }catch(e){console.error('v706 report');}
  return r;
 };
 w._v706=true;window[fn]=w;
}
function boot(){
 wrapOnboarding('importOnboardingMembershipRows','members',()=>db.memberRecords||[],()=>db.membershipImports||[]);
 wrapOnboarding('importOnboardingOfficerRows','officers',()=>db.officerRecords||[],()=>db.officerImports||[]);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
