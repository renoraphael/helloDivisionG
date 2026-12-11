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
 (db.database?.specialMeetings||[]).filter(e=>e.communityEvent&&inRange(e.date)).forEach(e=>{
  const span=e.endDate&&e.endDate>e.date;
  items.push({date:e.date,end:span?e.endDate:'',label:span?`${+e.date.slice(8)}–${prettyDate(e.endDate).replace(/ \d{4}$/,'')}`:'',title:e.title,who:e.districtEvent?'Division G':e.area||'Community',where:e.venue||'',detail:e.districtEvent?e.notes||'':'',type:e.districtEvent?'conference':'event',rank:e.districtEvent?1:4});
 });
 /* A training session on the day the window closes shares that line. */
 const last=items.find(x=>x.type==='training'&&x.date===d.tliEnd);
 if(last){last.title+='; officer training window (Nov–Feb) closes';last.who='All clubs';}
 else items.push({date:d.tliEnd,title:'Officer training window closes (Nov–Feb)',who:'All clubs',type:'deadline',rank:2});
 items.push(
  {date:d.renewal,title:'Renewals due; clubs need 8 members',who:'All clubs',type:'deadline',rank:2},
  {date:d.paidClubs,label:'April',title:'Paid clubs counted for recognition',who:'Areas · Division',type:'deadline',rank:2},
  {date:d.visitR2,title:'Area Director visits, Round 2',who:'Area Directors',type:'deadline',rank:2},
  {date:d.yearEnd,title:'Term ends and Distinguished results; new Division G Director takes office 1 Jul',who:'Everyone',type:'deadline',rank:2});
 items.forEach(x=>x.label=x.label||prettyDate(x.date).replace(/ \d{4}$/,''));
 items.sort((a,b)=>a.date.localeCompare(b.date)||a.rank-b.rank);
 return {items,undated,from};
}
function keyDatesSlide(){
 const {items,undated,from}=keyDates(),now=today(),last=x=>x.end||x.date,next=items.find(x=>last(x)>=now),year=from.slice(0,4);
 const room=11,keep=new Set([...items].sort((a,b)=>(b===next)-(a===next)||(last(a)<now)-(last(b)<now)||a.rank-b.rank).slice(0,room)),shown=items.filter(x=>keep.has(x)),more=items.length-shown.length;
 const months=['January','February','March','April','May','June'];
 let month='';
 const rows=shown.map(x=>{
  const m=months[+x.date.slice(5,7)-1],first=m!==month;month=m;
  return `<div class="v729-row ${x.type}${first?' first':''}${last(x)<now?' past':''}${x===next?' next':''}"><div class="v729-mname">${first?m:''}</div><div class="v729-day">${E(x.label)}</div><div class="v729-what"><div class="v729-title">${E(x.title)}${x===next?'<span class="v729-next">Next up</span>':''}</div>${x.detail?`<div class="v729-detail">${E(x.detail)}</div>`:''}</div><div class="v729-where">${E(x.where||'')}</div><div class="v729-who">${E(x.who)}</div></div>`;
 }).join('');
 const notes=[more?`+ ${more} more in the calendar.`:'',undated.length?`Date to be announced: ${undated.map(x=>x.title+(x.where?` (${x.where})`:'')).join('; ')}.`:''].filter(Boolean).join(' ');
 const keys=[['contest','Contests'],['conference','District conference'],['deadline','Deadlines'],['other','Training and events']].filter(([k])=>items.some(x=>x.type===k||(k==='other'&&(x.type==='training'||x.type==='event'))));
 return slide(`Key dates — second half of 2026–27`,next?`Next up: ${next.title.split(';')[0]}, ${next.label} ${year}`:'All listed dates for this program year have passed',`<div class="v729-agenda${shown.length>9?' dense':''}">${rows}</div>${notes?`<div class="v728-note">${E(notes)}</div>`:''}<div class="v729-legend">${keys.map(([k,l])=>`<div class="v729-key"><div class="v729-swatch ${k}"></div><div>${l}</div></div>`).join('')}</div>`);
}
