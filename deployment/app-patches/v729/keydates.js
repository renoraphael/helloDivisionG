/* ---------- Key dates: second half of 2026-27 ---------- */
/* Only what the app already holds: scheduled contests, training sessions, community events and the season deadlines. */
function keyDates(){
 const d=hdgDeadlines(),from=`${d.yearEnd.slice(0,4)}-01-01`,inRange=v=>v&&String(v)>=from&&String(v)<=d.yearEnd;
 const where=x=>[x.venue,x.city].filter(v=>v&&v!=='TBA').join(', ');
 const items=[],undated=[];
 (db.contests||[]).forEach(c=>{
  const title=c.level==='Division'?'Division contest':c.level==='Area'?`Area contest ${c.coverage||c.area||''}`:c.title||'Contest';
  const who=c.level==='Area'?`Areas ${c.coverage||c.area||''}`:c.coverage||c.level||'Division G';
  const item={title,who,where:where(c),type:'contest',rank:1};
  if(inRange(c.date))items.push({...item,date:c.date,label:prettyDate(c.date).replace(/ \d{4}$/,'')});
  else if(!c.date){
   const end=/^end\s+([a-z]{3})[a-z]*\s+(\d{4})$/i.exec(String(c.targetWindow||'').trim());
   const m=end?['jan','feb','mar','apr','may','jun'].indexOf(end[1].toLowerCase())+1:0;
   if(m&&end[2]===d.yearEnd.slice(0,4))items.push({...item,date:`${end[2]}-0${m}-${new Date(+end[2],m,0).getDate()}`,label:`End ${prettyDate(`${end[2]}-0${m}-01`).split(' ')[1]}`});
   else undated.push(item);
  }
 });
 (db.tlis||[]).filter(t=>inRange(t.date)).forEach(t=>items.push({date:t.date,title:t.name,who:t.areas?`Officers · ${t.areas}`:'Club officers',where:where(t)||(t.mode==='Online'?'Online':''),type:'training',rank:1.5}));
 (db.database?.specialMeetings||[]).filter(e=>e.communityEvent&&inRange(e.date)).forEach(e=>items.push({date:e.date,title:e.title,who:e.area||'Community',where:e.venue||'',type:'event',rank:4}));
 items.push(
  {date:d.tliEnd,title:'Officer training window closes (Nov–Feb)',who:'All clubs',type:'deadline',rank:2},
  {date:d.renewal,title:'Renewals due; clubs need 8 members',who:'All clubs',type:'deadline',rank:2},
  {date:d.paidClubs,label:'April',title:'Paid clubs counted for recognition',who:'Areas · Division',type:'deadline',rank:2},
  {date:d.visitR2,title:'Area Director visits, Round 2',who:'Area Directors',type:'deadline',rank:2},
  {date:d.yearEnd,title:'Distinguished results; program year ends',who:'Clubs · Areas · Division',type:'deadline',rank:2});
 items.forEach(x=>x.label=x.label||prettyDate(x.date).replace(/ \d{4}$/,''));
 items.sort((a,b)=>a.date.localeCompare(b.date)||a.rank-b.rank);
 return {items,undated,from};
}
function keyDatesSlide(){
 const {items,undated,from}=keyDates(),now=today(),next=items.find(x=>x.date>=now),year=from.slice(0,4);
 const columns=['January','February','March','April','May','June'].map((month,i)=>{
  const all=items.filter(x=>+x.date.slice(5,7)===i+1),keep=new Set([...all].sort((a,b)=>(b===next)-(a===next)||a.rank-b.rank).slice(0,3)),shown=all.filter(x=>keep.has(x)),more=all.length-shown.length;
  return `<div class="v729-month"><div class="v729-mname">${month}</div>${shown.map(x=>`<div class="v729-date ${x.type}${x.date<now?' past':''}${x===next?' next':''}">${x===next?'<div class="v729-next">Next up</div>':''}<div class="v729-day">${E(x.label)}</div><div class="v729-what">${E(x.title)}</div>${x.where?`<div class="v729-where">${E(x.where)}</div>`:''}<div class="v729-who">${E(x.who)}</div></div>`).join('')||'<div class="v729-none">No fixed dates yet</div>'}${more?`<div class="v729-none">+ ${more} more</div>`:''}</div>`;
 }).join('');
 const note=undated.length?`<div class="v728-note">Date to be announced: ${undated.map(x=>E(x.title+(x.where?` (${x.where})`:''))).join('; ')}.</div>`:'';
 return slide(`Key dates — second half of 2026–27`,next?`Next up: ${next.title}, ${next.label} ${year}`:'All listed dates for this program year have passed',`<div class="v729-months">${columns}</div>${note}<div class="v729-legend">${[['contest','Contests'],['deadline','Deadlines'],...(items.some(x=>x.type==='training'||x.type==='event')?[['other','Training and events']]:[])].map(([k,l])=>`<div class="v729-key"><div class="v729-swatch ${k}"></div><div>${l}</div></div>`).join('')}</div>`);
}
