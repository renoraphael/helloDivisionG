/* v691 (owner request 9 December 2026), Bali Speakers Club deck: reveals that build on one layout.
   - Hall of Fame: the category slide and the winner slide share one layout; the winner slide adds the name.
   - Next theme: three slides on one layout: "Next Theme is" with the date, then the theme, then its question.
   The slides keep their keys, so presenters' show/hide choices carry over. */
(function(){
'use strict';
const prev=window.agendaPresentationSlides;
if(typeof prev!=='function'||prev.__v691r)return;
const STORE='hdg_hidden_slides_v481';
const load=()=>{try{return JSON.parse(localStorage.getItem(STORE)||'{}')||{};}catch(_){return {};}};
function bsc(deck,record){
 const hid=load()[record.id]||{};
 const has=k=>Object.prototype.hasOwnProperty.call(hid,k);
 let out=deck.map(s=>{
  const k=s.v481key||'';
  let m=/^hall-cat-(evaluation|topics|prepared)$/.exec(k);
  if(m)return Object.assign({},s,{layout:'hall-reveal',category:s.title,name:''});
  m=/^hall-(evaluation|topics|prepared)$/.exec(k);
  if(m){const cat=s.eyebrow||s.title||'',name=s.title&&s.title!==cat?s.title:'';return Object.assign({},s,{layout:'hall-reveal',category:cat,name});}
  return s;
 });
 const i=out.findIndex(s=>s.v481key==='next-theme-result');
 if(i>=0){
  const r=out[i],known=!!(r.title&&r.title!=='Next theme');
  const step=(key,n,extra)=>Object.assign({},r,{layout:'theme-reveal',step:n,v481key:key},extra||{},
   key==='next-theme-result'?{}:{defaultHidden:r.defaultHidden,hiddenV481:has(key)?!!hid[key]:!!r.hiddenV481});
  const slides=[step('next-theme-intro',1,{secret:false}),step('next-theme-result',2,{title:known?r.title:''})];
  if(r.subtitle)slides.push(step('next-theme-question',3));
  out.splice(i,1,...slides);
 }
 return out;
}
const next=function(record,key){
 const deck=prev.apply(this,arguments);
 if(key!=='bsc'||!record||!Array.isArray(deck))return deck;
 try{return bsc(deck,record);}catch(e){console.error('v691 BSC reveals',e);return deck;}
};
next.__v691r=true;window.agendaPresentationSlides=next;
})();
