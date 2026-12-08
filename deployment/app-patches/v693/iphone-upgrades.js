/* v681: features from the iPhone app brought to the web app (owner request 8 December 2026).
   - One search for everything: Cmd/Ctrl+K or the search button finds clubs, members (nicknames too), officers and app sections.
   - The screen stays awake while the meeting timer runs (Screen Wake Lock).
   - Posters and other images can go straight to the share sheet (WhatsApp, Instagram) after downloading.
   - Add to Home Screen: icon and full-screen launch. */
/* v693 (owner request 9 December 2026): on a computer you search right in the top bar: the Search button is a text
   field and the results drop down under it (no full-screen panel). Phones keep the search button and the sheet. */
(function(){
'use strict';
if(window.__hdgV681)return;window.__hdgV681=true;
const H=v=>String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const fold=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const digits=v=>String(v||'').replace(/\D/g,'').replace(/^0+/,'');
const D=()=>{try{return typeof db!=='undefined'&&db?db:null;}catch(_){return null;}};
const notice=(t,k)=>{try{if(typeof window.showDataSafetyNotice==='function')window.showDataSafetyNotice(t,k||'good');}catch(_){}};

/* ---------- one search for everything ---------- */
function sections(){
 const seen=new Set();
 return [...document.querySelectorAll('.nav .nav-link[data-tab], .member-community-nav [data-member-community-panel]')].filter(a=>a.getClientRects().length||a.closest('.member-community-nav')).map(a=>{
  const label=(a.dataset.navLabel||a.querySelector('strong')?.textContent||a.textContent||'').trim().replace(/\s+/g,' ');
  const key=(a.dataset.tab||a.dataset.memberCommunityPanel)+'|'+label;
  if(!label||seen.has(key))return null;seen.add(key);
  return {type:'Section',title:label,sub:'Go to',go:()=>a.click()};
 }).filter(Boolean).concat(installItems());
}
function clubItems(){
 const d=D();if(!d)return [];
 return (d.clubs||[]).map(c=>({type:'Club',title:c.name||'Club',sub:['Club '+digits(c.number),c.area?'Area '+c.area:''].filter(Boolean).join(' · '),
  keys:[c.name,digits(c.number),c.area?'area '+c.area:'',c.shortName,c.city],
  go:()=>{if(typeof window.openClubDirectory==='function'&&window.openClubDirectory(c.number)!==false)return;
   if(typeof window.openClub==='function')return window.openClub(c.id);document.querySelector('[data-tab="clubs"]')?.click();}}));
}
/* Every District 87 club (other divisions too): opens the District 87 explorer filtered to that club. */
function d87Items(){
 let rows=[];try{rows=typeof district87DirectoryRows==='function'?district87DirectoryRows():[];}catch(_){}
 const d=D(),own=new Set(((d&&d.clubs)||[]).map(c=>digits(c.number)));
 return rows.filter(c=>c&&c.name&&!own.has(digits(c.number))).map(c=>({type:'District 87',title:c.name,
  sub:['Division '+c.division,c.area?'Area '+c.area:'','Club '+digits(c.number)].filter(Boolean).join(' · '),
  keys:[c.name,digits(c.number),'division '+c.division],
  go:()=>{
   if(typeof window.openMemberCommunityPanel==='function'&&document.querySelector('[data-member-community-panel="district87"]'))window.openMemberCommunityPanel('district87');
   else if(typeof window.showCommunityPanel==='function'){document.querySelector('.nav [data-tab="community"]')?.click();window.showCommunityPanel('district87');}
   setTimeout(()=>{['d87Hub','d87Division','d87Area','d87Mode'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});
    const q=document.getElementById('d87Search');if(q){q.value=c.name;q.dispatchEvent(new Event('input',{bubbles:true}));}
    try{if(typeof renderDistrict87Explorer==='function')renderDistrict87Explorer();}catch(_){}
    setTimeout(()=>document.getElementById('d87ExplorerResults')?.scrollIntoView({block:'center'}),350);},250);
  }}));
}
function memberItems(){
 const d=D();if(!d)return [];
 const out=[];
 for(const m of d.memberRecords||[]){
  let nick=[];try{nick=typeof window.memberNicknames==='function'?window.memberNicknames(m):[m.nickname];}catch(_){}
  nick=(nick||[]).filter(Boolean);
  out.push({type:'Member',title:m.name,sub:[nick.length?'“'+nick.slice(0,2).join('”, “')+'”':'',m.clubName,m.memberId?'#'+digits(m.memberId):'',m.active===false?'Not active':''].filter(Boolean).join(' · '),
   keys:[m.name,...nick,m.memberId,digits(m.memberId),m.clubName],
   go:()=>{if(typeof window.showMemberDetail==='function')return window.showMemberDetail(m.key);if(typeof window.openMember==='function')window.openMember(m.key);}});
 }
 for(const o of d.officerRecords||[]){
  out.push({type:'Officer',title:o.name,sub:[o.role,o.clubName].filter(Boolean).join(' · '),keys:[o.name,o.role,o.clubName],
   go:()=>{const m=(d.memberRecords||[]).find(x=>o.memberId&&digits(x.memberId)===digits(o.memberId));
    if(m&&typeof window.showMemberDetail==='function')return window.showMemberDetail(m.key);
    const c=(d.clubs||[]).find(x=>digits(x.number)===digits(o.clubNumber));if(c&&typeof window.openClubDirectory==='function')window.openClubDirectory(c.number);}});
 }
 return out;
}
function score(it,q){
 const words=q.split(/\s+/).filter(Boolean).map(w=>/^\d+$/.test(w)?w.replace(/^0+(?=\d)/,''):w);const keys=(it.keys||[it.title]).concat(it.title).map(fold).filter(Boolean);
 let total=0;
 for(const w of words){let best=0;
  for(const k of keys){if(k===w)best=Math.max(best,100);else if(k.startsWith(w))best=Math.max(best,60);else if(k.split(/[\s,.()-]+/).some(p=>p.startsWith(w)))best=Math.max(best,40);else if(k.includes(w))best=Math.max(best,15);}
  if(!best)return 0;total+=best;}
 return total+(it.type==='Section'?5:it.type==='Club'?3:0);
}
let pal=null,items=[],hits=[],sel=0,lastFocus=null,mode='sheet',barQ=null;
function build(){
 pal=document.createElement('div');pal.id='hdgFind';pal.hidden=true;
 pal.innerHTML=`<div class="hdg-find-back" data-find-close></div><div class="hdg-find" role="dialog" aria-modal="true" aria-label="Search everything">
  <div class="hdg-find-in"><span aria-hidden="true">⌕</span><input id="hdgFindQ" type="search" autocomplete="off" spellcheck="false" placeholder="Search clubs, members, officers, sections" aria-controls="hdgFindList"><kbd data-find-close>esc</kbd></div>
  <div class="hdg-find-list" id="hdgFindList" role="listbox"></div>
  <div class="hdg-find-foot"><span><kbd>↑</kbd><kbd>↓</kbd> choose</span><span><kbd>↵</kbd> open</span><span class="hdg-find-k"><kbd>${/Mac|iPhone|iPad/.test(navigator.platform)?'⌘':'Ctrl'}</kbd><kbd>K</kbd> search anywhere</span><span class="hdg-find-esc"><kbd>esc</kbd> close</span></div></div>`;
 document.body.appendChild(pal);
 pal.addEventListener('click',e=>{if(e.target.closest('[data-find-close]'))close();const r=e.target.closest('[data-find-i]');if(r)pick(+r.dataset.findI);});
 pal.addEventListener('mousemove',e=>{const r=e.target.closest('[data-find-i]');if(r&&+r.dataset.findI!==sel){sel=+r.dataset.findI;mark();}});
 const q=pal.querySelector('#hdgFindQ');
 q.addEventListener('input',()=>{sel=0;list(q.value);});
 q.addEventListener('keydown',keys);
 /* in the drop-down, clicking a result must not take the focus away from the top-bar field */
 pal.addEventListener('mousedown',e=>{if(mode==='drop')e.preventDefault();});
}
function keys(e){
 if(e.key==='ArrowDown'){e.preventDefault();if(pal.hidden)return openDrop();sel=Math.min(hits.length-1,sel+1);mark();}
 else if(e.key==='ArrowUp'){e.preventDefault();sel=Math.max(0,sel-1);mark();}
 else if(e.key==='Enter'){e.preventDefault();pick(sel);}
 else if(e.key==='Escape'){e.preventDefault();const drop=mode==='drop';close();if(drop&&barQ){barQ.value='';barQ.blur();}}
}
/* v693: results under the top-bar field */
function place(){
 if(mode!=='drop'||!barQ)return;
 const r=(barQ.closest('#hdgFindBtn')||barQ).getBoundingClientRect(),box=pal.querySelector('.hdg-find');
 const w=Math.min(Math.max(r.width,480),innerWidth-24),left=Math.max(12,Math.min(r.left,innerWidth-w-12));
 box.style.cssText=`position:fixed;margin:0;left:${left}px;top:${r.bottom+8}px;width:${w}px;max-height:${Math.max(240,Math.min(560,innerHeight-r.bottom-24))}px`;
}
function openDrop(){
 if(!pal)build();
 if(pal.hidden||mode!=='drop'){items=[...sections(),...clubItems(),...memberItems(),...d87Items()];sel=0;}
 mode='drop';pal.classList.add('is-drop');pal.hidden=false;place();list(barQ?barQ.value:'');
}
function mark(){pal.querySelectorAll('[data-find-i]').forEach(r=>{const on=+r.dataset.findI===sel;r.setAttribute('aria-selected',on);if(on)r.scrollIntoView({block:'nearest'});});}
function openFind(){
 if(!pal)build();
 mode='sheet';pal.classList.remove('is-drop');pal.querySelector('.hdg-find').style.cssText='';
 items=[...sections(),...clubItems(),...memberItems(),...d87Items()];
 lastFocus=document.activeElement;pal.hidden=false;document.documentElement.classList.add('hdg-find-open');
 const q=pal.querySelector('#hdgFindQ');q.value='';sel=0;list('');setTimeout(()=>q.focus(),0);
}
function close(){if(!pal||pal.hidden)return;pal.hidden=true;
 if(mode==='drop'){mode='sheet';return;}
 document.documentElement.classList.remove('hdg-find-open');try{lastFocus&&lastFocus.focus&&lastFocus.focus();}catch(_){}}
function pick(i){const h=hits[i];if(!h)return;const drop=mode==='drop';close();if(drop&&barQ){barQ.value='';barQ.blur();}try{h.go();}catch(e){console.warn('search open',e);}}
document.addEventListener('mousedown',e=>{if(mode==='drop'&&pal&&!pal.hidden&&!pal.querySelector('.hdg-find').contains(e.target)&&!(e.target.closest&&e.target.closest('#hdgFindBtn')))close();},true);
window.addEventListener('resize',()=>place());window.addEventListener('scroll',()=>place(),true);
/* Results of one type stay together so each group heading appears once. */
const order={Section:0,Club:1,Member:2,Officer:3,'District 87':4};
function list(raw){
 const q=fold(raw).trim();
 if(q){const ranked=items.map(it=>[it,score(it,q)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
  const top=ranked.slice(0,40);const best={};top.forEach(([it,s])=>{best[it.type]=Math.max(best[it.type]||0,s);});
  hits=top.sort((a,b)=>(best[b[0].type]-best[a[0].type])||(order[a[0].type]-order[b[0].type])||(b[1]-a[1])||String(a[0].title).localeCompare(b[0].title)).map(x=>x[0]);
  return render(raw,q);}
 hits=sections().slice(0,12);return render(raw,q);
}
function render(raw,q){
 const box=pal.querySelector('#hdgFindList');
 if(!hits.length){box.innerHTML=`<p class="hdg-find-empty">Nothing found for “${H(raw)}”.</p>`;return;}
 let last='';
 box.innerHTML=(q?'':'<div class="hdg-find-group">Go to</div>')+hits.map((h,i)=>{const g=q&&h.type!==last?`<div class="hdg-find-group">${h.type==='Club'?'Clubs':h.type==='Member'?'Members':h.type==='Officer'?'Officers':h.type==='District 87'?'District 87 clubs':'Sections'}</div>`:'';last=h.type;
  return `${g}<div class="hdg-find-row" role="option" data-find-i="${i}" aria-selected="${i===sel}"><span class="hdg-find-ic t-${h.type.toLowerCase().replace(/\s+/g,'')}" aria-hidden="true">${h.type==='Club'||h.type==='District 87'?'◎':h.type==='Member'?'●':h.type==='Officer'?'★':'→'}</span><span><b>${H(h.title)}</b>${h.sub?`<small>${H(h.sub)}</small>`:''}</span></div>`;}).join('');
}
document.addEventListener('keydown',e=>{
 if((e.metaKey||e.ctrlKey)&&!e.altKey&&String(e.key).toLowerCase()==='k'){e.preventDefault();
  if(pal&&!pal.hidden){const drop=mode==='drop';close();if(drop&&barQ)barQ.blur();return;}
  if(barQ&&barQ.getClientRects().length){barQ.focus();barQ.select();openDrop();}else openFind();}
},true);
function addButton(){
 const visible=el=>el&&el.getClientRects().length>0;
 /* v684: in the top bar beside the bell, account and Export (owner: the sidebar spot was awkward);
    the sidebar stays a fallback for a screen without a visible top bar. */
 const bar=[...document.querySelectorAll('.toolbar-shell')].find(visible)||null;
 const host=bar||[...document.querySelectorAll('.nav, .member-community-nav')].find(visible)||null;
 let b=document.getElementById('hdgFindBtn');
 if(!b){
  /* v693: a real field; typing shows the results under it */
  b=document.createElement('div');b.id='hdgFindBtn';b.className='hdg-find-btn';b.setAttribute('role','search');
  b.innerHTML=`<span aria-hidden="true">⌕</span><input id="hdgFindBar" type="search" autocomplete="off" spellcheck="false" placeholder="Search clubs, members, officers…" aria-label="Search clubs, members, officers and sections" aria-controls="hdgFindList"><kbd>${/Mac|iPhone|iPad/.test(navigator.platform)?'⌘':'Ctrl'} K</kbd>`;
  barQ=b.querySelector('input');
  barQ.addEventListener('focus',()=>openDrop());
  barQ.addEventListener('input',()=>{sel=0;if(!pal||pal.hidden)openDrop();else list(barQ.value);});
  barQ.addEventListener('keydown',e=>{if(!pal)build();keys(e);});
  b.addEventListener('mousedown',e=>{if(e.target!==barQ){e.preventDefault();barQ.focus();}});
 }
 if(host){
  if(b.parentElement!==host){b.classList.remove('floating','in-nav','in-bar');b.classList.add(bar?'in-bar':'in-nav');
   const at=bar?host.firstElementChild:host.classList.contains('nav')?host.firstElementChild?.nextSibling:host.firstElementChild;host.insertBefore(b,at||null);}
 }else if(!b.parentElement){b.classList.add('floating');document.body.appendChild(b);}
 if(!document.getElementById('hdgFindFab')){const f=document.createElement('button');f.type='button';f.id='hdgFindFab';f.className='hdg-find-fab';f.setAttribute('aria-label','Search everything');f.innerHTML='<span aria-hidden="true">⌕</span>';f.addEventListener('click',openFind);document.body.appendChild(f);}
 if(bar)arrangeBar(bar);
 return !!host;
}
/* v685: the usual web order (owner request): search first, then actions, then small icons, account last.
   Search | Export, Present | Theme, Notifications | Account, Sign out. Moves only when the order is wrong,
   so an open menu is not disturbed; items this list does not know stay between the actions and the icons. */
const BAR_ORDER=[['#hdgFindBtn'],['.export-dropdown','.toolbar-present'],null,['#v622ThemeBtn','#taskBellDropdown','#emyViewToggle'],['#userSwitcher','#hdgToolbarSignOut','#hdgMemberSignOut']];
function arrangeBar(bar){
 const kids=[...bar.children],used=new Set(),want=[];
 BAR_ORDER.forEach(g=>{
  if(g)g.forEach(sel=>kids.forEach(k=>{if(!used.has(k)&&k.matches(sel)){used.add(k);want.push(k);}}));
  else want.push(null);
 });
 const rest=kids.filter(k=>!used.has(k)),final=[];
 want.forEach(k=>k===null?final.push(...rest):final.push(k));
 if(final.every((k,i)=>kids[i]===k))return;
 final.forEach(k=>bar.appendChild(k));
}

/* ---------- screen stays awake while the timer runs ---------- */
let lock=null,told=false,asking=false,denied=false;
async function wake(want){
 if(!('wakeLock' in navigator))return;
 if(!want)denied=false;
 if(asking||(want&&denied))return;
 asking=true;
 try{
  if(want&&!lock&&document.visibilityState==='visible'){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>{lock=null;});
   if(!told){told=true;notice('The screen stays on while the timer runs.');}}
  else if(!want&&lock){const l=lock;lock=null;await l.release();}
 }catch(e){if(e&&e.name==='NotAllowedError')denied=true;}
 asking=false;
}
function timerRunning(){try{return !!(typeof meetingTimerState!=='undefined'&&meetingTimerState&&meetingTimerState.running);}catch(_){return false;}}
setInterval(()=>wake(timerRunning()),1000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')wake(timerRunning());});

/* ---------- share images straight to WhatsApp or Instagram ---------- */
function shareOffer(file){
 let bar=document.getElementById('hdgShareBar');
 if(!bar){bar=document.createElement('div');bar.id='hdgShareBar';bar.className='hdg-share';bar.setAttribute('role','status');document.body.appendChild(bar);}
 bar.innerHTML=`<span class="hdg-share-t"><b>Downloaded</b><small>${H(file.name)}</small></span><button type="button" class="hdg-share-go">Share…</button><button type="button" class="hdg-share-x" aria-label="Close">✕</button>`;
 bar.hidden=false;clearTimeout(bar.__t);bar.__t=setTimeout(()=>{bar.hidden=true;},12000);
 bar.querySelector('.hdg-share-x').onclick=()=>{bar.hidden=true;};
 bar.querySelector('.hdg-share-go').onclick=async()=>{bar.hidden=true;try{await navigator.share({files:[file],title:file.name.replace(/\.[a-z0-9]+$/i,'')});}catch(e){if(e&&e.name!=='AbortError')notice('Sharing did not open on this device. The file is in your downloads.','warn');}};
}
function wrapDownload(){
 const base=window.downloadBlob;
 if(typeof base!=='function'||base.__v681)return false;
 const w=function(filename,content,type){
  const r=base.apply(this,arguments);
  try{
   const blob=content instanceof Blob?content:new Blob([content],{type:type||'application/octet-stream'});
   if(/^image\/(png|jpe?g|webp)$|^application\/pdf$/.test(blob.type)&&navigator.canShare){
    const f=new File([blob],(r&&r.filename)||filename,{type:blob.type});
    if(navigator.canShare({files:[f]}))shareOffer(f);
   }
  }catch(_){}
  return r;
 };
 w.__v681=true;window.downloadBlob=w;try{downloadBlob=w;}catch(_){}
 return true;
}

/* ---------- Add to Home Screen ---------- */
function homeScreen(){
 const head=document.head;if(!head||head.querySelector('link[rel="manifest"]'))return;
 const add=(tag,attrs)=>{const el=document.createElement(tag);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));head.appendChild(el);};
 add('link',{rel:'manifest',href:'manifest.webmanifest'});
 add('link',{rel:'apple-touch-icon',href:'icons/icon-180.png'});
 add('meta',{name:'apple-mobile-web-app-capable',content:'yes'});
 add('meta',{name:'mobile-web-app-capable',content:'yes'});
 add('meta',{name:'apple-mobile-web-app-title',content:'Hello G'});
 add('meta',{name:'apple-mobile-web-app-status-bar-style',content:'black'});
 if(!head.querySelector('meta[name="theme-color"]'))add('meta',{name:'theme-color',content:'#004165'});
}
let installEvt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;});
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
function installItems(){
 if(standalone())return [];
 if(installEvt)return [{type:'Section',title:'Install Hello Division G as an app',sub:'Opens in its own window',keys:['install app','home screen'],go:async()=>{try{installEvt.prompt();await installEvt.userChoice;}catch(_){}installEvt=null;}}];
 if(/iPhone|iPad/.test(navigator.userAgent))return [{type:'Section',title:'Add to Home Screen',sub:'Share button, then “Add to Home Screen”',keys:['install app','home screen'],go:()=>notice('In Safari tap the Share button, then “Add to Home Screen”.')}];
 return [];
}

/* ---------- start ---------- */
function start(tries=0){
 homeScreen();
 const ok=wrapDownload();
 const placed=document.body?addButton():false;
 if((!ok||!placed)&&tries<20)setTimeout(()=>start(tries+1),1000);
}
/* The member app swaps sidebars when the window is resized across the phone breakpoint. */
let rz=0;window.addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(addButton,300);});
/* The top bar can be redrawn (account switch, theme): put the button back if it went missing. */
setInterval(()=>{const b=document.getElementById('hdgFindBtn');if(!b||!b.isConnected||!b.getClientRects().length)addButton();
 else if(b.parentElement&&b.parentElement.classList.contains('toolbar-shell'))arrangeBar(b.parentElement);},2000);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>start(),{once:true});else start();
})();
