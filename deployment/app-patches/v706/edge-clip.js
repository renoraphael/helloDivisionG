/* v706: (1) no text may sit at the very left edge of a clipping container (Montserrat glyphs overhang and get cut).
   Any overflow:hidden container that has text closer than 4px to its left edge is switched to overflow:clip with a clip
   margin, which keeps the clipping but lets the glyph overhang show. (2) Database Details: "Saved in · This browser" is
   shown once, and the unclear "District 87" count is labelled for what it counts. */
(function(){
'use strict';
if(window.__hdgV706b)return;window.__hdgV706b=true;
const $=id=>document.getElementById(id);
const PAGES=['data-hub','settings','tli','contests','area-overview'];
const clips=e=>/hidden|clip/.test(getComputedStyle(e).overflowX);
function scan(){
 const page=PAGES.map($).find(p=>p&&!p.hidden&&p.offsetParent!==null);if(!page)return;
 const w=document.createTreeWalker(page,NodeFilter.SHOW_TEXT),hit=new Set();let n;
 const r=document.createRange();
 while((n=w.nextNode())){
  if(!n.nodeValue.trim())continue;const el=n.parentElement;if(!el||/SCRIPT|STYLE/.test(el.tagName))continue;
  r.selectNodeContents(n);const rc=r.getClientRects()[0];if(!rc||rc.width<1||rc.height<1)continue;
  let a=el;
  while(a&&a!==page.parentElement){
   if(!a.classList.contains('v706-oc')&&clips(a)){
    const ar=a.getBoundingClientRect();if(ar.width<1)break;
    const gap=rc.left-(ar.left+(parseFloat(getComputedStyle(a).borderLeftWidth)||0));
    if(gap<4&&rc.left>=ar.left-1)hit.add(a);
    break;
   }
   if(a.classList.contains('v706-oc'))break;
   a=a.parentElement;
  }
 }
 hit.forEach(a=>a.classList.add('v706-oc'));
}
function details(){
 const h=$('dbControlStats');if(h){
  [...h.querySelectorAll('.db-control-stat')].forEach(s=>{
   const l=s.querySelector('span'),t=l&&l.textContent.trim();
   if(t==='Saved in'&&!s.hidden)s.hidden=true;                 /* shown once, in "Saved on this computer" */
   if(t==='District 87'){l.textContent='Directory clubs';}
  });
 }
}
let tm=0;
function soon(){clearTimeout(tm);tm=setTimeout(()=>{try{details();scan();}catch(e){console.error('v706 edge');}},120);}
function boot(){
 soon();
 PAGES.forEach(id=>{const p=$(id);if(p&&!p._v706){p._v706=true;new MutationObserver(soon).observe(p,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','open']});}});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
window.addEventListener('hashchange',()=>{setTimeout(boot,60);setTimeout(soon,500);});
window.addEventListener('resize',soon);
document.addEventListener('click',()=>setTimeout(soon,250),true);
})();
