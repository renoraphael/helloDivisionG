/* v751 shell: search button, recent clubs (this browser only), Data freshness dot, pop-up closing. No saved data is changed. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const KEY='hdgRecentClubs';
if(!/Mac|iPhone|iPad/.test(navigator.platform))$('hsKbd').textContent='Ctrl K';
$('hsSearch').addEventListener('click',()=>{if(window.hdgOpenFind)window.hdgOpenFind();});

/* the last three club profiles opened; the colour dot is the club's own brand colour (Division G clubs only) */
const read=()=>{try{const v=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(v)?v.filter(x=>typeof x==='string').slice(0,3):[];}catch(_){return [];}};
let drawn='';
function recent(){
 if(typeof db==='undefined'||!db)return;
 const items=read().map(n=>{
  const c=(db.clubs||[]).find(x=>String(x.number)===n);if(!c)return null;
  let brand=null;try{brand=calendarClubBrand(c.number);}catch(_){}
  const name=(brand&&brand.shortName)||String(c.name||'Club').replace(/\s*\btoastmasters( club)?\b/ig,'').trim()||String(c.name||'Club');
  return {n,name,full:String(c.name||''),colour:brand&&brand.known&&/^[0-9a-f]{6}$/i.test(brand.fill)?'#'+brand.fill:''};
 }).filter(Boolean);
 const sig=JSON.stringify(items);if(sig===drawn)return;drawn=sig;
 const list=$('hsRecentList');list.textContent='';
 items.forEach(it=>{
  const b=document.createElement('button');b.type='button';b.className='hs-item';b.title=it.full;
  const dot=document.createElement('span');dot.className='hs-club-dot';if(it.colour)dot.style.background=it.colour;
  const t=document.createElement('span');t.className='hs-t';t.textContent=it.name;
  b.append(dot,t);b.addEventListener('click',()=>window.openClubDirectory(it.n));list.appendChild(b);
 });
 $('hsRecent').hidden=!items.length;
}
const open=window.openClubDirectory;
if(typeof open==='function')window.openClubDirectory=function(){
 const r=open.apply(this,arguments);
 if(r!==false){
  try{const n=String(activeClubProfileNumber||'');if(n)localStorage.setItem(KEY,JSON.stringify([n].concat(read().filter(x=>x!==n)).slice(0,3)));}catch(_){}
  recent();
 }
 return r;
};

/* Data: a dot only when the worst freshness is not green (v750 rules) */
function dot(){
 const el=$('hsDataDot'),worst=window.hdgDataWorst?window.hdgDataWorst():'';
 const show=worst==='soon'||worst==='bad',label=worst==='bad'?'Needs update':'Check soon';
 el.hidden=!show;el.classList.toggle('s-bad',worst==='bad');
 if(show){el.setAttribute('role','img');el.setAttribute('aria-label',label);el.title=label;}
}

/* the account row uses a short name: "First L." for long names; the account menu keeps the full one */
const who=$('userDisplayName');
function shortName(){
 const w=who.textContent.trim().split(/\s+/);
 if(w.length>2&&!document.body.classList.contains('role-member'))who.textContent=w[0]+' '+w[w.length-1].charAt(0)+'.';
}
new MutationObserver(shortName).observe(who,{childList:true,characterData:true,subtree:true});
shortName();

/* the bell closes on Escape or a click elsewhere */
const bell=$('taskBellDropdown');
document.addEventListener('click',e=>{if(bell.open&&!bell.contains(e.target))bell.open=false;},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&bell.open){bell.open=false;bell.querySelector('summary').focus();}});

/* hover labels: every icon-only button shows its aria-label after .35s of hover, on keyboard focus, or on a long press */
const tip=document.createElement('div');tip.id='dsTip';tip.setAttribute('aria-hidden','true');document.body.appendChild(tip);
const TIPPED='.ds-ico[aria-label],#hdgFindFab';
const tipped=t=>t&&t.closest?t.closest(TIPPED):null;
let tipFor=null,tipTimer=0,pressTimer=0,longPress=false;
function hideTip(){clearTimeout(tipTimer);tipFor=null;tip.classList.remove('show');}
function showTip(el){
 if(!el.isConnected||!el.getClientRects().length)return;
 tip.textContent=el.getAttribute('aria-label');
 const r=el.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;
 /* above the button, pulled inward at a screen edge; below it when there is no room above */
 tip.style.left=Math.round(Math.max(8,Math.min(r.left+r.width/2-w/2,document.documentElement.clientWidth-w-8)))+'px';
 tip.style.top=Math.round(r.top-h-8>=4?r.top-h-8:r.bottom+8)+'px';
 tip.classList.add('show');
}
function waitTip(el,ms){if(tipFor===el)return;hideTip();tipFor=el;tipTimer=setTimeout(()=>showTip(el),ms);}
document.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const el=tipped(e.target);if(el)waitTip(el,350);else hideTip();});
document.addEventListener('pointerout',e=>{if(!e.relatedTarget&&e.pointerType!=='touch')hideTip();});
document.addEventListener('focusin',e=>{const el=tipped(e.target);if(el&&el.matches(':focus-visible'))waitTip(el,0);});
document.addEventListener('focusout',hideTip);
document.addEventListener('pointerdown',e=>{
 hideTip();longPress=false;clearTimeout(pressTimer);
 const el=tipped(e.target);
 if(el&&e.pointerType==='touch')pressTimer=setTimeout(()=>{longPress=true;tipFor=el;showTip(el);},500);
});
['pointerup','pointercancel'].forEach(t=>document.addEventListener(t,()=>{clearTimeout(pressTimer);if(longPress)setTimeout(hideTip,1500);}));
/* a long press only reads the label; it does not press the button */
window.addEventListener('click',e=>{if(longPress&&tipped(e.target)){e.preventDefault();e.stopImmediatePropagation();}longPress=false;},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideTip();});
window.addEventListener('scroll',hideTip,true);

function paint(){if(document.hidden)return;try{recent();dot();}catch(e){console.error('v751',e);}}
setInterval(paint,3000);
window.addEventListener('hashchange',()=>setTimeout(paint,50));
if(document.readyState==='complete')setTimeout(paint,0);else window.addEventListener('load',()=>setTimeout(paint,0));
})();
