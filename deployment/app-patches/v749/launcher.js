<script id="v749-launcher">
/* v749: the Presentation page is a launcher with one card per deck, and the toolbar deck menu shows the same decks.
   Names, descriptions and facts come from here only, so the menu and the cards cannot drift apart.
   Buttons call the same functions as before; the decks and PowerPoint exports are unchanged. */
(function(){
'use strict';
if(window.__hdgV749)return;window.__hdgV749=true;
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const IC={
 slides:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8"/>',
 calendar:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>',
 play:'<path d="M8 5.5v13l10.5-6.5z"/>',
 download:'<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/>',
 chart:'<path d="M5 20v-8M10 20V5M15 20v-6M20 20V9"/>',
 people:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.2-5.4 6.5-5.4s5.7 1.8 6.5 5.4M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.9c1.9.7 3.1 2.4 3.6 5.1"/>',
 phone:'<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>'};
const svg=(n,cls)=>`<svg class="v749-ic${cls?' '+cls:''}" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const user=()=>{try{return activeDashboardUser()||{};}catch(_){return {};}};
const isAD=()=>user().role==='area-director';
function decks(){
 const u=user(),ad=isAD();
 return [
  {key:'situation',name:ad?`Area ${u.area} update`:'Situation report',desc:ad?`Area ${u.area}: clubs, members and what needs attention`:'Division G update for the council',tone:'blue',icon:'chart'},
  ad?null:{key:'training',name:'District Officer Training',desc:'Division G for District 87 officers',tone:'green',icon:'people'},
  ad?null:{key:'promo',name:'App promo',desc:'One slide about the Hello Division G! app',tone:'gold',icon:'phone'} /* Area Directors have no promo slide */
 ].filter(Boolean);
}
window.hdgRunDeck=k=>{if(k==='promo')hdgOpenPromo();else hdgStartDeck(k);};

/* facts and cover slides, taken from the real deck builder once per state of the data */
let facts=null,factsKey='';
function snapshot(){try{const s=(db.membershipImports||[])[0]?.date||latestMembershipSnapshotDate();return s?prettyDate(s):'';}catch(_){return '';}}
const stateKey=()=>{const u=user();return [u.id,u.role,u.area,db&&db.updated,snapshot(),document.documentElement.className].join('|');};
function ensure(){
 const k=stateKey(),overlay=$('presentation'),slides=$('slides');
 if(facts&&factsKey===k)return facts;
 if(!overlay||!slides||overlay.classList.contains('active'))return facts; /* never rebuild under an open deck */
 const prev=window.__hdgDeck,f={counts:{},covers:{}};
 try{
  for(const kind of isAD()?['situation']:['situation','training']){
   window.__hdgDeck=kind;buildSlides();
   const all=[...slides.querySelectorAll('.slide')];
   f.counts[kind]=all.length;
   if(all[0]){all[0].classList.add('active');f.covers[kind]=all[0].outerHTML;}
   const promo=all.find(x=>x.classList.contains('v728-promo'));
   if(promo){promo.classList.add('active');f.covers.promo=promo.outerHTML;}
  }
 }catch(e){console.warn('v749 covers',e);}
 finally{window.__hdgDeck=prev;slides.innerHTML='';}
 facts=f;factsKey=k;return f;
}
function slideMeta(key){
 if(key==='promo')return '1 slide';
 const n=facts&&facts.counts[key];
 return n?`${n} slides · about ${Math.max(1,Math.round(n*80/60))} min`:'Slides from the live dashboard';
}

/* The thumbnail is the real cover slide in its own shadow tree, so it cannot clash with the presentation's ids.
   It gets all the app's style rules, under stand-in html and body elements, so it is styled like the slide itself. */
let sheets=null;
function slideSheets(){
 if(sheets)return sheets;
 const walk=rules=>{const out=[];for(const r of rules){
  if(r.selectorText!==undefined||r.appendRule&&r.name!==undefined)out.push(r.cssText); /* style and keyframes rules */
  else if(r.cssRules&&r.conditionText!==undefined){const inner=walk(r.cssRules);if(inner.length)out.push(r.cssText.slice(0,r.cssText.indexOf('{')+1)+inner.join('')+'}');}
  else if(r.cssRules&&r.media){const inner=walk(r.cssRules);if(inner.length)out.push(`@media ${r.media.mediaText}{${inner.join('')}}`);}
 }return out;};
 const text=[];
 for(const s of document.styleSheets){let rules;try{rules=s.cssRules;}catch(_){continue;}text.push(...walk(rules));}
 const app=new CSSStyleSheet();app.replaceSync(text.join('\n'));
 const own=new CSSStyleSheet();own.replaceSync(`:host{display:block;position:absolute;inset:0;overflow:hidden}
  html,body{display:contents!important}
  #presentation#presentation#presentation{position:absolute!important;inset:0!important;display:block!important;opacity:1!important;visibility:visible!important;padding:0!important;margin:0!important;transform:none!important;width:auto!important;height:auto!important;min-height:0!important;pointer-events:none!important;transition:none!important}
  #slides#slides#slides{position:absolute!important;inset:0!important;height:auto!important;margin:0!important;padding:0!important}
  #slides#slides#slides .slide{display:block!important}
  .v728-page{display:none!important}
  *,*::before,*::after{transition:none!important}`);
 sheets=[app,own];return sheets;
}
function stage(html){
 const h=document.createElement('html'),bd=document.createElement('body');
 for(const [from,to] of [[document.documentElement,h],[document.body,bd]])for(const at of from.attributes)if(at.name==='class'||at.name.startsWith('data-'))to.setAttribute(at.name,at.value);
 bd.innerHTML=`<div id="presentation" class="presentation"><div id="slides">${html}</div></div>`;
 h.appendChild(bd);return h;
}
const fit=new ResizeObserver(list=>list.forEach(e=>{const w=e.target.shadowRoot&&e.target.shadowRoot.getElementById('presentation');if(w&&e.contentRect.width)w.style.setProperty('--v728k',String(e.contentRect.width/1280));}));
/* a still picture: entrance animations jump to their end, repeating ones (the phone's screens) stop on their first screen */
function still(el){
 for(const a of el.getAnimations({subtree:true})){
  try{if(a.effect.getComputedTiming().endTime===Infinity){a.pause();a.currentTime=1500;}else a.finish();}catch(_){}
 }
}
function paint(box){
 const host=box.querySelector('.v749-shot'),html=facts&&facts.covers[box.dataset.thumb];
 if(!host||!html||host._key===factsKey)return;
 try{
  const root=host.shadowRoot||host.attachShadow({mode:'open'});
  root.adoptedStyleSheets=slideSheets();
  root.replaceChildren(stage(html));
  const wrap=root.getElementById('presentation');
  still(wrap);
  if(host.clientWidth)wrap.style.setProperty('--v728k',String(host.clientWidth/1280));
  fit.observe(host);host._key=factsKey;box.classList.add('has');
 }catch(e){console.warn('v749 thumbnail',e);box.classList.remove('has');}
}
const thumb=d=>`<span class="v749-thumb v749-${d.tone}" data-thumb="${d.key}" aria-hidden="true">${svg(d.icon,'big')}<span class="v749-shot"></span></span>`;

/* toolbar deck menu (opened by the v734 script) */
window.hdgDeckMenuHTML=()=>{ensure();return decks().map(d=>`<button type="button" role="menuitem" class="v749-row" data-deck="${d.key}">${thumb(d)}<span class="v749-txt"><strong>${esc(d.name)}</strong><span>${esc(d.desc)}</span><small>${esc(slideMeta(d.key))}</small></span></button>`).join('');};
window.hdgDeckThumbs=menu=>menu.querySelectorAll('[data-thumb]').forEach(paint);

/* Presentation page */
function card(d){
 const act=d.key==='promo'
  ?`<button class="btn primary" type="button" onclick="hdgOpenPromo()">${svg('play')}Show</button>`
  :`<button class="btn primary" type="button" onclick="hdgStartDeck('${d.key}')">${svg('play')}Present</button><button class="btn ghost" type="button" onclick="exportCanvaPptx('${d.key}')" aria-label="Download ${esc(d.name)} as PowerPoint">${svg('download')}PPTX</button>`;
 return `<article class="card v749-card" data-deck="${d.key}">${thumb(d)}<h3>${esc(d.name)}</h3><p class="v749-desc">${esc(d.desc)}</p><ul class="v749-meta"><li>${svg('slides')}<span data-meta="slides"></span></li><li>${svg('calendar')}<span data-meta="date"></span></li></ul><div class="v749-actions">${act}</div></article>`;
}
function render(){
 const box=$('v749Launcher');if(!box)return;
 const list=decks(),sig=list.map(d=>d.key+d.name).join('|');
 if(box._sig!==sig){box._sig=sig;box.innerHTML=list.map(card).join('');}
 if(!box.offsetParent)return; /* draw the covers only when the page is on screen */
 ensure();
 const date=snapshot();
 box.querySelectorAll('.v749-card').forEach(c=>{
  const a=c.querySelector('[data-meta="slides"]'),b=c.querySelector('[data-meta="date"]'),m=slideMeta(c.dataset.deck),t=date?'Data as of '+date:'No membership list yet';
  if(a.textContent!==m)a.textContent=m;if(b.textContent!==t)b.textContent=t;
  paint(c.querySelector('[data-thumb]'));
 });
}
function boot(){
 render();
 const box=$('v749Launcher');
 if(box&&window.IntersectionObserver)new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting))render();}).observe(box);
 window.addEventListener('hashchange',()=>setTimeout(render,60));
 setInterval(()=>{const b=$('v749Launcher');if(b&&b.offsetParent)render();},1500);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
</script>
