/* v729 (owner, 11 December 2026): the District 87 Annual Conference in Kuching, 21-23 May 2027, as an ordinary community
   calendar entry. The owner wrote 2026; the 2026 conference is past, so 2027. No days are given for the meetings and contests
   held there. Added once, and not at all if such an entry already exists. Written only by the Division Director, and in the
   cloud app only once the shared record is loaded, so it syncs. */
(function(){
 const ID='district87-conference-kuching-2027';
 const waiting=()=>!!document.getElementById('hdg-cloud-styles')&&!document.body.classList.contains('hdg-authorized');
 const run=()=>{try{
  if(typeof db==='undefined'||!db||!db.database||db.database.d87ConferenceV729===true||waiting())return;
  if(activeDashboardUser().role!=='division-director')return;
  const list=db.database.specialMeetings;
  if(!Array.isArray(list)||!(db.clubs||[]).length)return;
  const exists=list.some(e=>e&&(e.id===ID||(/^2027-05/.test(String(e.date))&&/kuching|annual conference|district\s*87 conference/i.test(`${e.title||''} ${e.venue||''}`))));
  if(!exists)list.push({id:ID,clubNumber:'',clubName:'District 87',brand:'District 87',area:'District 87',areaScope:['G1','G2','G3','G4'],
   communityEvent:true,districtEvent:true,title:'District 87 Annual Conference — Kuching',date:'2027-05-21',endDate:'2027-05-23',start:'',end:'',timezone:'WITA',
   mode:'In-person',venue:'Kuching, Sarawak, Malaysia',
   notes:'At the conference: District Executive Committee Meeting (DECM) · District Council Meeting (DCM), where the next Division G Director is confirmed · District contests.',
   createdBy:'division',createdAt:new Date().toISOString()});
  db.database.d87ConferenceV729=true;
  if(!exists&&typeof saveData==='function')saveData();
 }catch(e){console.warn('v729 District conference',e);}};
 const go=()=>{
  let p=null;try{p=typeof DURABLE_INIT_PROMISE!=='undefined'?DURABLE_INIT_PROMISE:null;}catch(_){}
  const later=()=>[600,4000,15000].forEach(ms=>setTimeout(run,ms));
  (p&&typeof p.then==='function'?p:Promise.resolve()).then(later,later);
  new MutationObserver(()=>setTimeout(run,1500)).observe(document.body,{attributes:true,attributeFilter:['class']});
  window.addEventListener('hashchange',()=>setTimeout(run,300));
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
