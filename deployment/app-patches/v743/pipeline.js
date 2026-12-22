/* v743: pipeline update (owner, 22 Dec 2026). Applies once to a record that still holds the old starting text, so later edits are never overwritten. */
(function(){
 'use strict';
 const UPDATES=[
  {id:'p-sidoarjo-speaking',old:['No meetings started yet. Expected format is in-person or hybrid.'],
   set:{stage:'Meeting planned',date:'2027-01-08',notes:'First meeting on 8 Jan 2027; promotion under way.'}},
  {id:'p-kampung-inggris',old:['Two demo meetings completed so far.'],
   set:{stage:'Building membership',members:11,notes:'11 interested; plans to become a club in January.'}},
  {id:'p-makassar-new',old:['Plan: Ubud Toastmasters (G4) moves to Makassar under new leadership instead of a new charter.','Reno will coordinate with Makassar leadership. This may become a renamed / transferred Ubud Toastmasters rather than a brand-new charter.'],
   set:{notes:'Ubud (G4) moves here under new leadership.'}},
  {id:'p-surabaya-university',old:['Potential new club at a university in Surabaya. University and meeting format still TBD.'],
   set:{notes:'University and format still to be confirmed.'}}
 ];
 function apply(){
  projects();dot();
  if(typeof db==='undefined'||!db||!Array.isArray(db.prospects))return;
  let changed=false;
  UPDATES.forEach(u=>{const p=db.prospects.find(x=>x.id===u.id);if(p&&u.old.includes(p.notes)){Object.assign(p,u.set);changed=true;}});
  if(changed){try{saveData();}catch(_){}try{renderProspects();}catch(_){}}
 }
 /* Projects: the Sidoarjo project gets its first meeting (8 Jan 2027) and an update. Skipped when the project is missing or already has that meeting. */
 const OLD_GOAL='New club for Sidoarjo, East Java. Currently in the planning stage; the preparation team meets by call.';
 function projects(){
  let w=null;try{w=window.pwWorkspaceV614&&window.pwWorkspaceV614.store();}catch(_){}
  if(!w||!Array.isArray(w.projects))return;
  const pr=w.projects.find(x=>x.name==='Sidoarjo Speaking Club');
  if(!pr||w.meetings.some(m=>m.projectId===pr.id&&m.date==='2027-01-08'))return;
  const id=k=>k+Date.now().toString(36)+Math.random().toString(36).slice(2,6),now=new Date().toISOString();
  w.meetings.push({id:id('m'),projectId:pr.id,title:'First meeting of Sidoarjo Speaking Club',date:'2027-01-08',start:'',end:'',tz:'WIB',location:'',attendees:'Sidoarjo Speaking Club preparation team',agenda:'',notes:'',decisions:'',status:'scheduled',repeat:'none',created:now});
  if(pr.goal===OLD_GOAL)pr.goal='New club for Sidoarjo, East Java. Concept planning is done and promotion is under way. First meeting on 8 Jan 2027.';
  w.updates.push({id:id('u'),projectId:pr.id,date:now.slice(0,10),text:'Concept planning is done; promotion is under way. First meeting is on 8 Jan 2027.'});
  try{persistLocalState();}catch(_){}try{window.pwWorkspaceV614.render();}catch(_){}
 }
 /* District 87 DOT, 8-10 Jan 2027, Kuala Lumpur: a community event, so it shows in the calendar and on the Key dates slide.
    Written once, only by the Division Director, and (in the cloud app) only after the shared record has loaded. */
 const DOT_ID='district87-dot-kl-2027';
 function dot(){
  try{
   if(typeof db==='undefined'||!db||!db.database||db.database.d87DotV743===true)return;
   if(!!document.getElementById('hdg-cloud-styles')&&!document.body.classList.contains('hdg-authorized'))return;
   if(activeDashboardUser().role!=='division-director')return;
   const list=db.database.specialMeetings;if(!Array.isArray(list)||!(db.clubs||[]).length)return;
   const exists=list.some(e=>e&&(e.id===DOT_ID||(/^2027-01/.test(String(e.date))&&/\bDOT\b|district officer training/i.test(`${e.title||''}`))));
   if(!exists)list.push({id:DOT_ID,clubNumber:'',clubName:'District 87',brand:'District 87',area:'District 87',areaScope:['G1','G2','G3','G4'],communityEvent:true,districtEvent:false,
    title:'District 87 DOT',date:'2027-01-08',endDate:'2027-01-10',start:'',end:'',timezone:'WITA',mode:'In-person',venue:'Kuala Lumpur, Malaysia',notes:'',createdBy:'division',createdAt:new Date().toISOString()});
   db.database.d87DotV743=true;
   if(!exists){try{saveData();}catch(_){}}
  }catch(e){console.warn('v743 DOT event',e);}
 }
 function start(){apply();let n=0;const t=setInterval(()=>{apply();if(++n>30)clearInterval(t);},1000);try{if(window.HDGCloud&&Array.isArray(HDGCloud.afterRemoteApply))HDGCloud.afterRemoteApply.push(apply);}catch(_){}}
 if(document.readyState==='complete')setTimeout(start,0);else window.addEventListener('load',()=>setTimeout(start,0));
})();
