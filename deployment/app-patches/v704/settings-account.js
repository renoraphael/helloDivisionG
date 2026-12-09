/* v704: the signed-in-only Settings cards ("Sync & account" and "Privacy and your data") are restyled into the same
   grouped list as the rest of Settings. These cards are injected by the cloud scripts after the page renders, so this
   watches #settings and moves the existing nodes (status text, Retry, Sign out, Officer access, the Privacy button) into
   rows. No handler or id is replaced; the old empty cards are hidden. In the plain offline file there is nothing to do. */
(function(){
'use strict';
if(window.__hdgV704a)return;window.__hdgV704a=true;
const $=id=>document.getElementById(id);
const ICON={
 cloud:'<path d="M7 18h10.5a3.5 3.5 0 0 0 .5-6.95A5.5 5.5 0 0 0 7.4 9.6 4.2 4.2 0 0 0 7 18z"/>',
 key:'<circle cx="8.5" cy="12" r="3.5"/><path d="M12 12h8M17 12v3M20 12v2.5"/>',
 out:'<path d="M10 4H6.5A1.5 1.5 0 0 0 5 5.5v13A1.5 1.5 0 0 0 6.5 20H10M15 8l4 4-4 4M19 12H9"/>',
 lock:'<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>'};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
const ic=(k,t)=>`<i class="v704-ic t-${t}">${svg(k)}</i>`;
const CHEV='<i class="v704-chev" aria-hidden="true"></i>';

function root(){
 let r=$('v704');if(r)return r;
 const S=$('settings');if(!S)return null;
 r=document.createElement('div');r.id='v704';
 const after=$('v700');
 if(after&&after.parentNode===S)after.after(r);else S.appendChild(r);
 return r;
}
function group(r,key,title){
 let g=r.querySelector(':scope>.v704-group[data-g="'+key+'"]');
 if(!g){g=document.createElement('section');g.className='v704-group';g.dataset.g=key;g.innerHTML=`<h3>${title}</h3><div class="v704-list"></div>`;r.appendChild(g);}
 return g.querySelector('.v704-list');
}

function account(card){
 const bar=$('hdg-cloud-bar'),status=$('hdg-cloud-status'),retry=$('hdg-retry'),out=$('hdg-signout');
 if(!bar||!status||!retry||!out)return false;
 const r=root();if(!r)return false;
 const list=group(r,'account','Account');
 const row=document.createElement('div');row.className='v704-row v704-sync';
 row.innerHTML=`${ic('cloud','blue')}<div class="v704-txt"><b></b><small></small></div><div class="v704-ctl"></div>`;
 row.querySelector('.v704-txt').appendChild(status);status.classList.add('v704-vh');
 row.querySelector('.v704-ctl').appendChild(retry);retry.classList.add('v704-btn');
 list.appendChild(row);
 const conflict=$('hdg-conflict');if(conflict){conflict.classList.add('v704-conflict');list.appendChild(conflict);}
 const admin=$('hdg-admin');if(admin){admin.classList.add('v704-disc');list.appendChild(admin);
  const sm=admin.querySelector('summary');if(sm&&!sm.querySelector('.v704-ic'))sm.innerHTML=`${ic('key','gold')}<span class="v704-txt"><b>Officer access</b><small>Approve or remove an officer's access</small></span>${CHEV}`;}
 const o=document.createElement('div');o.className='v704-row v704-signout';
 out.classList.add('v704-outbtn');out.innerHTML=`${ic('out','red')}<span class="v704-txt"><b>Sign out</b><small>You will need to sign in again</small></span>${CHEV}`;
 o.appendChild(out);list.appendChild(o);
 const paint=()=>{
  const t=status.textContent.trim(),kind=bar.dataset.kind||'ok';
  let label=t,hint='',tone='blue';
  const m=/^Synced(?:\s*·\s*revision\s*(\d+))?/i.exec(t);
  if(m){label='Synced';hint='Changes are shared'+(m[1]?' · revision '+m[1]:'');tone='green';}
  else if(kind==='conflict'){label='Needs your attention';hint=t;tone='red';}
  else if(kind==='offline'){label='Not synced yet';hint=t;tone='gold';}
  else if(kind==='auth'){label='Sign in again';hint=t;tone='red';}
  else if(/^Connecting/i.test(t)){label='Connecting';hint='Checking the shared version';tone='blue';}
  const b=row.querySelector('.v704-txt>b'),s=row.querySelector('.v704-txt>small');
  if(b.textContent!==label)b.textContent=label;
  if(s.textContent!==hint)s.textContent=hint;
  row.dataset.tone=tone;
  if(retry.textContent!=='Refresh')retry.textContent='Refresh';
  if(admin&&admin.hidden!==(admin.dataset.h==='1'))admin.dataset.h=admin.hidden?'1':'0';
 };
 new MutationObserver(paint).observe(status,{childList:true,characterData:true,subtree:true});
 new MutationObserver(paint).observe(bar,{attributes:true,attributeFilter:['data-kind']});
 paint();
 card.dataset.v704='1';card.classList.add('v704-gone');
 return true;
}
function privacy(card){
 const btn=card.querySelector('button');if(!btn)return false;
 const r=root();if(!r)return false;
 const list=group(r,'privacy','Privacy');
 const row=document.createElement('div');row.className='v704-row v704-privacy';
 btn.className='v704-outbtn v704-nav';btn.innerHTML=`${ic('lock','violet')}<span class="v704-txt"><b>Privacy and your data</b><small>See what is kept about you, or ask for a correction</small></span>${CHEV}`;
 row.appendChild(btn);list.appendChild(row);
 const rest=[...card.children].filter(n=>n!==btn);
 rest.forEach(n=>{n.classList.add('v704-aside');list.appendChild(n);});
 card.dataset.v704='1';card.classList.add('v704-gone');
 return true;
}
function run(){
 try{
  const S=$('settings');if(!S)return;
  const sc=$('hdg-sync-card'),pc=$('hdg-privacy-settings');
  if(sc&&!sc.dataset.v704)account(sc);
  if(pc&&!pc.dataset.v704&&pc.parentElement===S)privacy(pc);
  const r=$('v704');if(r){const g=r.querySelectorAll(':scope>.v704-group');g.forEach(x=>x.style.order=x.dataset.g==='account'?'1':'2');}
 }catch(e){console.error('v704',e);}
}
function boot(){
 run();
 const S=$('settings');if(S&&!S._v704){S._v704=true;let t=0;new MutationObserver(()=>{clearTimeout(t);t=setTimeout(run,50);}).observe(S,{childList:true});}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
window.addEventListener('hashchange',()=>setTimeout(boot,0));
})();
