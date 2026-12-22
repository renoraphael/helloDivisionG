/* v743: pipeline update (owner, 22 Dec 2026). Applies once to a record that still holds the old starting text, so later edits are never overwritten. */
(function(){
 'use strict';
 const UPDATES=[
  {id:'p-sidoarjo-speaking',oldNotes:'No meetings started yet. Expected format is in-person or hybrid.',
   set:{stage:'Meeting planned',date:'2027-01-08',notes:'Concept planning is done and promotion is under way. First meeting on 8 Jan 2027. Expected format is in-person or hybrid.'}},
  {id:'p-kampung-inggris',oldNotes:'Two demo meetings completed so far.',
   set:{stage:'Building membership',members:11,notes:'11 people are interested already. They plan to become a prospective club in January. Two demo meetings completed.'}}
 ];
 function apply(){
  if(typeof db==='undefined'||!db||!Array.isArray(db.prospects))return;
  let changed=false;
  UPDATES.forEach(u=>{const p=db.prospects.find(x=>x.id===u.id);if(p&&p.notes===u.oldNotes){Object.assign(p,u.set);changed=true;}});
  if(changed){try{saveData();}catch(_){}try{renderProspects();}catch(_){}}
 }
 function start(){apply();let n=0;const t=setInterval(()=>{apply();if(++n>30)clearInterval(t);},1000);try{if(window.HDGCloud&&Array.isArray(HDGCloud.afterRemoteApply))HDGCloud.afterRemoteApply.push(apply);}catch(_){}}
 if(document.readyState==='complete')setTimeout(start,0);else window.addEventListener('load',()=>setTimeout(start,0));
})();
