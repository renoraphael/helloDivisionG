/* v687 (owner request 8 December 2026), Bali Speakers Club deck:
   - Hall of Fame awards take two clicks: a category slide ("Favourite Table Topics of the Night"),
     then the winner slide (still secret until shown). Order: Evaluator, Table Topics, Prepared Speech.
   - a Guest Comments slide before the Group Photo. */
(function(){
'use strict';
const prev=window.agendaPresentationSlides;
if(typeof prev!=='function'||prev.__v687)return;
const STORE='hdg_hidden_slides_v481';
const load=()=>{try{return JSON.parse(localStorage.getItem(STORE)||'{}')||{};}catch(_){return {};}};
function bsc(deck,record){
 const hid=load()[record.id]||{};
 const mk=(s,key,hiddenByDefault)=>Object.assign({tone:'bsc'},s,{v481key:key,defaultHidden:!!hiddenByDefault,hiddenV481:Object.prototype.hasOwnProperty.call(hid,key)?!!hid[key]:!!hiddenByDefault});
 const ORDER=['evaluation','topics','prepared'];
 const winners={};ORDER.forEach(k=>{const s=deck.find(x=>x.v481key==='hall-'+k);if(s)winners[k]=s;});
 const out=deck.filter(s=>!/^hall-(evaluation|topics|prepared)$/.test(s.v481key||''));
 let at=out.findIndex(s=>s.v481key==='hall');at=at<0?out.findIndex(s=>s.v481key==='group-photo'):at+1;if(at<0)at=out.length;
 const awards=[];
 ORDER.forEach(k=>{const w=winners[k];if(!w)return;
  /* the category follows the winner slide: hidden until a winner is known, unless the presenter changed it */
  const catKey='hall-cat-'+k,catHidden=Object.prototype.hasOwnProperty.call(hid,catKey)?!!hid[catKey]:!!w.hiddenV481;
  awards.push(Object.assign(mk({layout:'hall-category',type:'hall of fame',title:w.eyebrow||'Hall of Fame'},catKey,w.defaultHidden),{hiddenV481:catHidden}),w);});
 out.splice(at,0,...awards);
 const photo=out.findIndex(s=>s.v481key==='group-photo');
 out.splice(photo<0?out.length:photo,0,mk({layout:'guest-comments',type:'guest comments',title:'Guest Comments',subtitle:'We would love to hear from our guests'},'guest-comments'));
 return out;
}
const next=function(record,key){
 const deck=prev.apply(this,arguments);
 if(key!=='bsc'||!record||!Array.isArray(deck))return deck;
 try{return bsc(deck,record);}catch(e){console.error('v687 BSC hall',e);return deck;}
};
next.__v687=true;window.agendaPresentationSlides=next;
})();
