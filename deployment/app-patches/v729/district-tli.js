/* v729 (owner, 11 December 2026): District 87 hosts an online TLI on 28 February 2027. Added once as an ordinary TLI session,
   and not at all if any session already exists on that date (an owner-entered one is never duplicated). It counts as TLI 2.
   Written only by the Division Director, and in the cloud app only once the shared record is loaded, so it syncs. */
(function(){
 const DATE='2027-02-28';
 const waiting=()=>!!document.getElementById('hdg-cloud-styles')&&!document.body.classList.contains('hdg-authorized');
 const run=()=>{try{
  if(typeof db==='undefined'||!db||!db.database||db.database.districtTliV729===true||waiting())return;
  if(activeDashboardUser().role!=='division-director')return;
  const lists=[...new Set([db.database.tlis,db.tlis].filter(Array.isArray))];
  if(!lists.length||!lists.some(list=>list.length))return;
  const exists=lists.some(list=>list.some(t=>t&&t.date===DATE));
  if(!exists){
   const session={id:'tli-district87-online-2027-02-28',name:'Online TLI — District 87',type:'Supplementary TLI',round:'tli2',status:'Planned',date:DATE,
    start:'',end:'',timezone:'',mode:'Online',city:'',island:'',venue:'',areas:'G1, G2, G3, G4',lead:'District 87',registered:0,attendance:0,clubs:0,officers:0,notes:'Hosted by District 87.'};
   lists.forEach(list=>list.push(session));
  }
  db.database.districtTliV729=true;
  if(!exists&&typeof saveData==='function')saveData();
 }catch(e){console.warn('v729 District TLI',e);}};
 const go=()=>{
  let p=null;try{p=typeof DURABLE_INIT_PROMISE!=='undefined'?DURABLE_INIT_PROMISE:null;}catch(_){}
  const later=()=>[600,4000,15000].forEach(ms=>setTimeout(run,ms));
  (p&&typeof p.then==='function'?p:Promise.resolve()).then(later,later);
  new MutationObserver(()=>setTimeout(run,1500)).observe(document.body,{attributes:true,attributeFilter:['class']});
  window.addEventListener('hashchange',()=>setTimeout(run,300));
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
