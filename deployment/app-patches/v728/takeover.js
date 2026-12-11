/* v728 (owner, 11 December 2026): the Makassar plan is to take over Ubud Toastmasters, not to charter a new club. Applied once,
   to the seeded pipeline entry only while its name and notes are still the original text (an owner edit is never overwritten).
   Written only by the Division Director, and in the cloud app only once the shared record is loaded, so it syncs. */
(function(){
 const ID='p-makassar-new',OLD_NAME='New Toastmasters Club in Makassar',
  OLD_NOTES='Reno will coordinate with Makassar leadership. This may become a renamed / transferred Ubud Toastmasters rather than a brand-new charter.';
 const NAME='Makassar club (Ubud Toastmasters takeover)',NOTES='Plan: Ubud Toastmasters (G4) moves to Makassar under new leadership instead of a new charter.';
 const waiting=()=>!!document.getElementById('hdg-cloud-styles')&&!document.body.classList.contains('hdg-authorized');
 const run=()=>{try{
  if(typeof db==='undefined'||!db||!db.database||db.database.makassarTakeoverV728===true||waiting())return;
  if(activeDashboardUser().role!=='division-director')return;
  const found=[db.prospects,db.database.prospects].flatMap(list=>(list||[]).filter(p=>p&&p.id===ID));
  if(!found.length)return;
  const original=found.filter(p=>p.name===OLD_NAME&&p.notes===OLD_NOTES);
  original.forEach(p=>{p.name=NAME;p.notes=NOTES;});
  db.database.makassarTakeoverV728=true;
  if(original.length&&typeof saveData==='function')saveData();
 }catch(e){console.warn('v728 takeover update',e);}};
 const go=()=>{
  let p=null;try{p=typeof DURABLE_INIT_PROMISE!=='undefined'?DURABLE_INIT_PROMISE:null;}catch(_){}
  const later=()=>[600,4000,15000].forEach(ms=>setTimeout(run,ms));
  (p&&typeof p.then==='function'?p:Promise.resolve()).then(later,later);
  new MutationObserver(()=>setTimeout(run,1500)).observe(document.body,{attributes:true,attributeFilter:['class']});
  window.addEventListener('hashchange',()=>setTimeout(run,300));
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
