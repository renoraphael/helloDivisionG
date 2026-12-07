 const embedded = __DCP_REPORT__;
 let report = embedded;
 let activeClub = null;
 const feed = 'https://raw.githubusercontent.com/renoraphael/helloDivisionG/dcp-feed/docs/dcp-report.json';
 function valid(r){
  return r && r.year===embedded.year && /^\d{4}-\d\d-\d\d$/.test(r.date) &&
   typeof r.month==='string' && r.clubs && Object.keys(embedded.clubs).every(id=>r.clubs[id]) &&
   Object.entries(r.clubs).every(([id,c])=>/^\d{8}$/.test(id) && c &&
    [c.goals,c.members,c.growth].every(Number.isInteger) && c.members>=0 && c.goals>=0 && c.goals<=10 &&
    Array.isArray(c.progress) && c.progress.length===12 && c.progress.every(x=>Number.isInteger(x)&&x>=0));
 }
 function model(club){
  const number=String(club.number).padStart(8,'0');
  const local=db?.database && /^\d{8}$/.test(number) && Number(number)>0
   ? window.HelloDivisionG?.dcp?.getClub(number,report.year) : null;
  const r=report.clubs[number];
  if(local && (!r || local.reportingDate>report.date))return {
   goals:local.totalGoalsMet, members:local.membership.current, growth:local.membership.net,
   progress:ids.map(id=>local.criteria[id]?.progress??null), date:local.reportingDate, period:local.programYear
  };
  if(r)return {...r,date:report.date,period:report.month+' reporting period'};
  return {goals:club.dcpGoals??null,members:null,growth:null,progress:ids.map(()=>null),date:null,period:''};
 }
 function segments(goals){
  return '<i class="dcp-segments" aria-hidden="true">'+Array.from({length:10},(_,i)=>'<b'+(i<goals?' class="earned"':'')+'></b>').join('')+'</i>';
 }
 function tile(club){
  const {goals}=model(club);
  return '<strong data-dcp-score>'+(goals==null?'—':esc(goals)+'/10')+'</strong>'+segments(goals);
 }
 window.hdgDcpTile=tile;
 function build(number){
  const club=db.clubs.find(c=>String(c.number).padStart(8,'0')===number);
  if(!club)return null;
  const m=model(club);
  const summary=[['Reported goals',m.goals==null?'—':m.goals+'/10'],['Members',m.members??'—'],['Net growth',m.growth>0?'+'+m.growth:m.growth??'—']];
  const head='<div class="dcp-stats">'+summary.map(([key,value])=>'<div><small>'+key+'</small><strong>'+esc(value)+'</strong></div>').join('')+'</div>';
  const groups=['Education','Membership','Officer training','Administration'];
  const rows=ids.map((id,i)=>{
   const value=m.progress[i],target=targets[i],met=value>=target;
   const remaining=value==null?'Awaiting report':met?'Target met':(target-value)+' remaining';
   const group={0:0,6:1,8:2,10:3}[i];
   return (group===undefined?'':'<h3>'+groups[group]+'</h3>')+'<div class="dcp-goal"><div><span>'+id.toUpperCase()+'. '+esc(labels[i])+'</span><b>'+(value??'—')+'/'+target+'</b></div><div><progress aria-label="'+esc(labels[i])+'" max="'+target+'" value="'+Math.min(value??0,target)+'" class="'+(met?'met':'')+'"></progress><small>'+remaining+'</small></div></div>';
  }).join('');
  const comparison=db.clubs.filter(c=>report.clubs[String(c.number).padStart(8,'0')]).map(c=>({name:c.name,goals:model(c).goals})).sort((a,b)=>(b.goals??-1)-(a.goals??-1)||a.name.localeCompare(b.name));
  const overview=comparison.length>1?'<details><summary>Compare club DCP scores</summary>'+comparison.map(c=>'<div class="dcp-rank"><span>'+esc(c.name)+'</span>'+segments(c.goals)+'<b>'+(c.goals??'—')+'/10</b></div>').join('')+'</details>':'';
  const date=m.date?new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(m.date+'T12:00:00Z')):'';
  return {title:'DCP · '+club.name,html:'<p class="dcp-detail-muted">'+(date?'Official report · '+esc(date)+' · '+esc(m.period):'Club record · Official goal breakdown unavailable')+'</p>'+head+overview+rows+'<p class="dcp-detail-muted">Both training periods earn one point together. Both administration requirements earn one point together.</p><a href="https://dashboards.toastmasters.org/ClubReport.aspx?id='+encodeURIComponent(number)+'" target="_blank" rel="noopener">Open official Club Status ↗</a>'};
 }
 function refreshViews(){
  document.querySelectorAll('[data-dcp-detail]').forEach(el=>{
   const c=db.clubs.find(c=>String(c.number).padStart(8,'0')===el.dataset.dcpDetail.padStart(8,'0'));
   const old=el.querySelector('[data-dcp-score]');
   if(c&&old){old.nextElementSibling?.remove();old.outerHTML=tile(c);}
  });
  const d=document.getElementById('dcpDetailDialog');
  if(d?.open && activeClub){const view=build(activeClub);if(view)d.querySelector('.dcp-detail-content').innerHTML=view.html;}
 }
 let lastCheck=0;
 async function refresh(){
  if(location.protocol!=='https:' || Date.now()-lastCheck<900000)return;
  lastCheck=Date.now();
  try{
   const response=await fetch(feed,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-cache'});
   if(!response.ok)return;
   const latest=await response.json();
   if(valid(latest)&&latest.date>=report.date){
    report=latest;
    try{localStorage.setItem('hdg.public.dcp.v679',JSON.stringify(report));}catch{}
    refreshViews();
   }
  }catch{/* Keep the last verified public report available offline. */}
 }
 try{const cached=JSON.parse(localStorage.getItem('hdg.public.dcp.v679'));if(valid(cached)&&cached.date>=report.date)report=cached;}catch{}
 window.addEventListener('focus',refresh);
 window.addEventListener('online',()=>{lastCheck=0;refresh();});
 refresh();
