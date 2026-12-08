/* v691 (owner request 9 December 2026), Bali Speakers Club deck: the Timer is not one of the General
   Evaluation speakers. The GE session ends with the usual Timer's Report slide (after the General
   Evaluator), like every other session; the GE speaker slides count only the speakers that remain. */
(function(){
'use strict';
const prev=window.agendaPresentationSlides;
if(typeof prev!=='function'||prev.__v691)return;
const STORE='hdg_hidden_slides_v481';
const load=()=>{try{return JSON.parse(localStorage.getItem(STORE)||'{}')||{};}catch(_){return {};}};
function bsc(deck,record){
 const i=deck.findIndex(s=>s.v481key==='ge-role-timer');
 if(i<0)return deck;
 const timer=deck[i].title||'';
 const out=deck.filter((s,j)=>j!==i);
 const roles=out.filter(s=>/^ge-role-/.test(s.v481key||''));
 const n=roles.length;
 const renum=out.map(s=>{if(!/^ge-role-/.test(s.v481key||''))return s;const k=roles.indexOf(s)+1;return Object.assign({},s,{eyebrow:`General Evaluation · ${k} of ${n}`});});
 const hid=load()[record.id]||{},key='timer-ge';
 const slide={layout:'timing-report',type:'timer',title:'Timer’s Report',subtitle:timer,tone:'bsc',flowStage:'ge',v481key:key,defaultHidden:false,
  hiddenV481:Object.prototype.hasOwnProperty.call(hid,key)?!!hid[key]:false};
 const at=renum.findIndex(s=>s.v481key==='ge-role-ge');
 renum.splice(at<0?renum.length:at+1,0,slide);
 return renum;
}
const next=function(record,key){
 const deck=prev.apply(this,arguments);
 if(key!=='bsc'||!record||!Array.isArray(deck))return deck;
 try{return bsc(deck,record);}catch(e){console.error('v691 GE timer',e);return deck;}
};
next.__v691=true;window.agendaPresentationSlides=next;
})();
