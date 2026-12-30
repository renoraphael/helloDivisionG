// Inside the existing event-editor closure. Reuse its role, readiness and date helpers.
function board760(){ct760.draw()}
const ct760={};
function install760(){
 const places=['first','second','third'],div='Division G',cat=()=>db.ui.activeContestCategory;
 const ad=()=>user().role==='area-director',areas=()=>roleOwnContestAreas(),clubs=()=>roleClubs();
 const rows=()=>roleScopedContests().slice().sort(byDate);
 const icons={
  plus:'M12 5v14M5 12h14',download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  Venue:'M3 21h18M5 21V5l10-2v18M15 9h4v12M9 9h2M9 13h2M9 17h2',
  Judges:'M3 20h9M4 15 15 4M11 3l10 10M7 7l10 10M8 6l5-5M16 16l5-5',
  Contestants:'M4 20v-2a5 5 0 0 1 10 0v2M12 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0M16 4q6 3 0 6M16 13q5 1 5 7',
  Promotion:'M3 9h5l11-5v16L8 15H3zM8 9v6l2 5H7l-2-5M22 10v4',
  poster:'M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M16 8h.1',
  calendar:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16M9 14h.1m4 0h.1',
  x:'M6 6l12 12M6 18 18 6'
 };
 const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
 const tool=(k,label)=>`<button type="button" data-ct="${k}" class="ds-btn ds-m ds-ico ${k==='plus'?'ds-pri':'ds-quiet'}" title="${label}" aria-label="${label}">${icon(k)}</button>`;
 const text=k=>k===CONTEST_CATEGORIES[3]?'Pidato':k;
 const result=(s,id,c=cat())=>contestResult(s,id,c);
 const held=r=>places.some(p=>!!r[p]);
 const club=id=>clubs().find(c=>String(c.id)===String(id));
 const accepted=(s,id,r)=>s==='club'?automaticClubRepresentatives(r,club(id).area):s==='area'?automaticAreaRepresentatives(r):automaticDivisionRepresentatives(r);
 const pool=(s,id)=>s==='club'?clubContestantPool(club(id)):s==='area'?areaContestantPool(id,cat()):divisionContestantPool(cat());
 const allowed=(s,id)=>user().role!=='member'&&(s==='club'?club(id)&&clubContestEligibility(club(id)).eligible:s==='area'?areas().some(a=>a.code===id):s==='division'&&id===div&&!ad());
 const checks=c=>[['Venue',c.venueConfirmed],['Judges',c.judgesConfirmed],['Contestants',contestantsReady717(c)],['Promotion',c.promoReady]];
 const date=d=>d?pretty(d).replace(/,?\s+\d{4}$/,''):'';
 const areaColor=a=>`--edge:var(--ds-area-${Number(String(a).slice(-1))||1},var(--ds-accent-2))`;
 const season=()=>{const d=cspCalendarDate(),y=Number(d.slice(0,4))-(Number(d.slice(5,7))<7?1:0);return y+'–'+String(y+1).slice(-2)};
 const chip=(k,label,id,cls='',extra='')=>`<button type="button" class="ct-chip ${cls}" data-ct="${k}" data-id="${H(id)}" ${extra}>${H(label)}</button>`;
 let opened='',drag=null,context=null;
 const modal=()=>$i('rank760');
 function topbar(){
  let t=$i('ctTop');
  if(!t){
   const bar=$i('hdgTop');t=document.createElement('div');t.id='ctTop';
   if(bar)bar.insertBefore(t,bar.querySelector('.hs-controls'));else $i('contests').prepend(t);
   t.onclick=click;
   const box=$i('ct760');
   box.onclick=modal().onclick=click;
   modal().onclose=()=>{if(!modal().open){context=null;modal().replaceChildren()}};
   box.ondragstart=e=>{
    const el=e.target.closest('[data-drag]');if(!el)return;
    drag={...el.dataset,category:cat()};
    e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',drag.drag);
   };
   box.ondragend=()=>{drag=null};
   box.ondragover=e=>{const slot=e.target.closest('[data-place]');if(validDrop(slot)){e.preventDefault();slot.classList.add('ct-over')}};
   box.ondragleave=e=>e.target.closest('[data-place]')?.classList.remove('ct-over');
   box.ondrop=e=>{
    e.preventDefault();const slot=e.target.closest('[data-place]');if(!validDrop(slot))return;
    slot.classList.remove('ct-over');
    const {scope,id,place}=slot.dataset;
    assign(scope,id,place,drag.drag);drag=null;
   };
   new MutationObserver(draw).observe($i('contests'),{attributes:true,attributeFilter:['hidden']});
  }
  return t;
 }
 function validDrop(b){return b&&drag&&drag.category===cat()&&drag.scope===b.dataset.scope&&drag.id===b.dataset.id&&allowed(drag.scope,drag.id)}
 function summary(events){
  const soon=events.filter(e=>!['Completed','Cancelled','Postponed'].includes(e.status));
  const next=soon.find(e=>e.date&&e.date>=cspCalendarDate());
  const eligible=clubs().filter(c=>clubContestEligibility(c).eligible);
  const missing=soon.filter(e=>!e.judgesConfirmed&&e.level!=='District').length;
  return `<span>${icon('calendar')} Next <b>${next?H(date(next.date)+' · '+next.title):'No date set'}</b></span>
   <span><b>${eligible.filter(c=>held(result('club',c.id))).length} of ${eligible.length}</b> eligible clubs with results</span>
   <span class="${missing?'ct-warn':''}"><b>${missing}</b> ${missing===1?'event needs':'events need'} judges</span>
   <span><b>${areas().filter(a=>held(result('area',a.code))).length} of ${areas().length}</b> Area results in</span>`;
 }
 function eventCard(c){
  const edit=contestAllowed(c,user())&&c.level!=='District';
  const d=c.date?new Date(c.date+'T12:00:00'):null;
  const valid=d&&Number.isFinite(+d);
  const when=valid?d.toLocaleDateString('en-GB',{month:'short'}):c.targetWindow||'Date pending';
  const time=c.start?[c.start,c.end].filter(Boolean).join('–')+' '+eventTimezoneInfo(c).alias:'Time pending';
  const details=[c.mode!=='In-person'&&c.mode,c.mode!=='Online'&&c.city].filter(Boolean).join(' · ');
  const chair=(c.chair||'').trim();
  return `<article class="ct-card ct-event">
   <button class="ct-open" data-ct="event" data-id="${H(c.id)}" title="${edit?'Edit':'View'} ${H(c.title)}">
   <span class="ct-date">${valid?d.toLocaleDateString('en-GB',{weekday:'short'}):'TBD'}<strong>${valid?d.getDate():'–'}</strong></span>
   <span><b>${H(c.title||c.coverage||c.level)}</b><small>${H(when+' · '+time)}</small></span></button>
   <div class="ct-tags"><span class="ct-chip ${['Confirmed','Completed'].includes(c.status)?'ct-good':'ct-warn'}">${H(c.status||'Planning')}</span>${details?`<small>${H(details)}</small>`:''}</div>
   <div class="ct-line"><button class="ct-flags" data-ct="team" data-id="${H(c.id)}" aria-label="${H(c.title)} team and readiness">${checks(c).map(([k,on])=>`<span class="${on?'ct-good':''}" title="${k} · ${on?'ready':'pending'}" aria-label="${k} ${on?'ready':'pending'}">${icon(k)}</span>`).join('')}</button>
   <span class="ct-avatar" title="Chair · ${H(chair||'Unassigned')}">${H(chair?chair.split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase():'–')}</span></div></article>`;
 }
 function clubColumn(a){
  const list=clubs().filter(c=>c.area===a.code),ok=list.filter(c=>clubContestEligibility(c).eligible);
  return `<div class="ct-box" style="${areaColor(a.code)}"><div class="ct-line"><b>${H(a.code)}</b><small>${ok.filter(c=>held(result('club',c.id))).length} of ${ok.length} held</small></div>
  <div class="ct-tags">${list.map(c=>{
   const q=clubContestEligibility(c),r=result('club',c.id);
   const label=q.eligible?`${c.name} · up to ${clubRepresentativeLimit(c.area)} advance`:`${c.name} · ${q.members} of ${q.minimum} members · not in good standing`;
   return chip('club',c.name,c.id,!q.eligible?'ct-out':held(r)?'ct-good':'ct-empty',`title="${H(label)}" aria-label="${H(label)}"`);
  }).join('')||'<small>No clubs</small>'}</div></div>`;
 }
 function podium(s,id,title,event){
  const r=result(s,id),items=pool(s,id),reps=accepted(s,id,r);
  const expand=s==='division'||opened===id||held(r);
  const attr=`data-scope="${s}" data-id="${H(id)}"`;
  const head=`<b>${H(title)}</b><small>${H(date(event?.date)||event?.targetWindow||'Date pending')}</small>`;
  return `<div class="ct-box" style="${s==='area'?areaColor(id):'--edge:var(--ds-maroon)'}">
  ${s==='area'?`<button class="ct-line" data-ct="expand" data-id="${H(id)}" aria-expanded="${expand}">${head}</button>`:`<div class="ct-line">${head}</div>`}
  ${expand?places.map((p,i)=>{
   const name=r[p],blocked=contestPlacementUnavailable(r,p),index=reps.indexOf(p);
   const label=blocked?'Unavailable':index<0?'':s==='division'?['District','Backup'][index]:'Advances';
   const hint=s==='division'?['Goes to District','Backup','—'][i]:i?'—':'Drop winner here';
   return `<button data-ct="rank" class="ct-slot" ${attr} data-place="${p}" ${name?`draggable="true" data-drag="${H(name)}"`:''}><i>${i+1}</i><span>${H(name||hint)}${name&&label?`<small class="${blocked?'ct-warn':'ct-pass'}">${label}</small>`:''}</span></button>`;
  }).join(''):''}
  <div class="ct-tags">${items.filter(x=>!places.some(p=>normalized(r[p]||'')===normalized(x.name))).map(x=>chip('rank',x.name,id,'',`data-scope="${s}" draggable="true" data-drag="${H(x.name)}" title="${H(x.source)} · Choose place"`)).join('')}</div>
  ${!items.length?`<small class="ct-tip">${s==='division'?`Up to ${areas().length*areaRepresentativeLimit()} finalists from Area results`:'Waiting for club results'}</small>`:''}
  ${expand?`<button class="ct-link" data-ct="rank" ${attr}>Edit places</button>`:''}</div>`;
 }
 function progress(events){
  const a=areas(),r=result('division',div),reps=automaticDivisionRepresentatives(r);
  if(!a.some(x=>x.code===opened))opened=a[0]?.code||'';
  const stage=(i,title,html)=>`<div class="ct-stage"><div class="ct-head"><i>${i}</i>${title}</div>${html}</div>`;
  const areaStage=a.map(x=>{
   const event=events.find(c=>c.level==='Area'&&(c.area===x.code||parseAreas715(c.coverage).includes(x.code)));
   return podium('area',x.code,x.code+' contestants',event);
  }).join('');
  return `<div class="ct-line"><strong>Who advances · ${H(text(cat()))}</strong><small>Only clubs in good standing may compete · Drag or tap names to place them</small></div>
  <div class="ct-flow">${stage(1,'Club winners',a.map(clubColumn).join(''))}
  ${stage(2,`Area results · top ${areaRepresentativeLimit()} advance`,areaStage)}
  ${ad()?'':stage(3,'Division result',podium('division',div,div+' finalists',events.find(c=>c.level==='Division'))+`<button class="ct-box ct-skip" data-ct="skip"><b>Can’t advance</b><small>Mark a winner unavailable. The next eligible place moves up.</small></button>`)}
  ${stage(4,'District 87',`<div class="ct-district">${['Representative','Backup'].map((k,i)=>`<small>${k}</small><b>${H(contestPlacementName(r,reps[i])||'Not decided yet')}</b>`).join('')}
  ${ad()?'':`<button class="ct-poster" data-ct="poster" ${held(r)?'':'disabled'}>${icon('poster')} Winners poster</button>`}</div>`)}
  </div>`;
 }
 function draw(){
  const root=$i('contests');if(!root)return;
  const t=topbar(),off=root.hidden||user().role==='member';
  document.body.classList.toggle('ct-active',!off);t.hidden=off;
  if(off){
   if(modal().open)modal().close();
   for(const id of ['events760','summary760','progress760'])$i(id).replaceChildren();
   return;
  }
  ensureContestResults();
  const events=rows();
  t.innerHTML=`<div class="ct-scroll"><div class="ds-seg" role="group" aria-label="Contest category">${CONTEST_CATEGORIES.map((k,i)=>`<button data-ct="category" data-id="${i}" aria-pressed="${cat()===k}">${H(text(k))}</button>`).join('')}</div></div><small>${season()} season</small>${tool('download','Download results and schedule')}${tool('plus','Add a contest')}`;
  $i('summary760').innerHTML=summary(events);
  $i('events760').innerHTML=events.map(eventCard).join('')+(events.some(c=>c.level==='District')?'':`<article class="ct-card ct-conference"><b>District 87 conference</b><small>Scheduled by the District</small><span>Our Division sends a representative and backup.</span></article>`);
  $i('progress760').innerHTML=progress(events);
 }
 function show(title,body){
  const d=modal();
  d.innerHTML=`<div class="ct-line"><b id="rankTitle760">${H(title)}</b>${tool('x','Close')}</div>${body}`;
  if(!d.open){d.showModal();d.scrollTop=0;}
 }
 function rank(scope,id,focus){
  if(!allowed(scope,id))return;
  const category=cat(),original=JSON.stringify(result(scope,id)),initial=JSON.parse(original),draft=JSON.parse(original);
  const items=pool(scope,id),area=scope==='club'?club(id).area:'';
  const limit=scope==='club'?clubRepresentativeLimit(area):scope==='area'?areaRepresentativeLimit():null;
  const form=document.createElement('form');
  form.id='podium760';
  form.innerHTML=places.map((p,i)=>{
   const label=['First','Second','Third'][i]+' place';
   const choices=items.slice();
   if(draft[p]&&!items.some(x=>x.name===draft[p]))choices.unshift({name:draft[p],source:'Saved result'});
   return `<section><h3 data-ic="star">${label}<small aria-live="polite"></small></h3>
    <div class="hds-g3"><div class="hds-f wide">
    <select id="name760${i}" aria-label="${label} contestant" data-choose="${p}"><option value="">No placement</option>${choices.map(x=>`<option value="${H(x.name)}">${H(x.name)}${x.source?' · '+H(x.source):''}</option>`).join('')}</select></div>
    <div class="ct-can"><select id="can760${i}" data-switch="Available" aria-label="${label} availability"><option value="true">Yes</option><option value="false">No</option></select></div></div></section>`;
  }).join('');
  const sections=[...form.querySelectorAll('section')];
  const blocked=p=>contestPlacementUnavailable(draft,p);
  function paint(){
   places.forEach((p,i)=>{
    const section=sections[i],status=section.querySelector('small');
    const role=scope==='club'?clubContestAdvancementRole(draft,p,area):contestAdvancementRole(scope,draft,p);
    status.textContent=role;
    status.className=blocked(p)?'ct-unavailable':role?'ct-advances':'';
    section.querySelector('[data-choose]').value=draft[p]||'';
    section.querySelector('[data-switch]').value=String(!blocked(p));
    section.querySelector('.ct-can').hidden=!draft[p];
    const button=section.querySelector('[role=switch]');
    if(button){
     button.setAttribute('aria-checked',String(!blocked(p)));
     button.setAttribute('aria-label','Available to advance · '+(draft[p]||p));
    }
   });
  }
  function place(p,name){
   draft.unavailable??={};
   for(const other of places){
    if(other===p||(name&&normalized(draft[other]||'')===normalized(name))){
     draft[other]=other===p?name:'';
     delete draft.unavailable[other];
    }
   }
  }
  form.onchange=e=>{
   const row=sections.indexOf(e.target.closest('section')),p=places[row];if(!p)return;
   if(e.target.dataset.choose)place(p,e.target.value);
   else if(e.target.hasAttribute('data-switch')){
    draft.unavailable??={};draft.unavailable[p]=e.target.value!=='true';
   }
   paint();
  };
  form.onsubmit=e=>{
   e.preventDefault();
   if(!allowed(scope,id)||category!==cat()||original!==JSON.stringify(result(scope,id))||
      places.some(p=>draft[p]&&draft[p]!==initial[p]&&!pool(scope,id).some(x=>x.name===draft[p]))){
    alert('The contest or eligible contestants changed. Reopen the podium to review the latest results.');return;
   }
   hdSheet.close(true);
   if(!held(draft)&&held(initial)){resetContestPodium(scope,id,category);return}
   for(const p of places)assign(scope,id,p,draft[p]||'');
   for(const p of places)if(draft[p]&&blocked(p)!==contestPlacementUnavailable(result(scope,id),p))
    toggleContestAdvancementAvailability(scope,id,category,p);
  };
  paint();
  if(hdSheet.open({form,eyebrow:'Contests · '+(area?'Club · '+area:scope==='area'?'Area':'Division'),
   title:scope==='club'?club(id).name:id,sub:category+' · '+(limit?'Up to '+limit+' advance':'Representative and backup'),
   saveLabel:'Save',focus:focus?'#name760'+places.indexOf(focus):'',
   clear:()=>{if(held(draft)&&confirm('Clear all three places and their availability? Save to apply.')){
    places.forEach(p=>place(p,''));paint();
   }}
  }))paint();
 }

 function assign(s,id,p,name){
  if(!allowed(s,id)||!places.includes(p))return;
  const r=result(s,id);
  if(name&&!pool(s,id).some(x=>x.name===name))return;
  if(name===r[p])return;
  if(s==='club'){
   if(r.unavailable)delete r.unavailable[p];
   setClubContestPlacement({dataset:{id,category:cat(),place:p},value:name});
  }else if(!name)clearContestWinner(s,id,cat(),p);
  else{
   const payload=JSON.stringify({name});
   contestDropWinner({preventDefault(){},currentTarget:{classList:{remove(){}},dataset:{dropScope:s,dropId:id,dropCategory:cat(),dropPlace:p}},dataTransfer:{getData:()=>payload}});
  }
 }
 function download(){
  const lines=[['Category','Stage','Contest','First','Second','Third','Unavailable places','Advancing','Backup']];
  for(const k of CONTEST_CATEGORIES){
   const add=(s,id,title)=>{
    const r=result(s,id,k),reps=s==='club'&&!clubContestEligibility(club(id)).eligible?[]:accepted(s,id,r);
    lines.push([k,s,title,...places.map(p=>r[p]),places.filter(p=>r[p]&&contestPlacementUnavailable(r,p)).join(', '),reps.slice(0,s==='division'?1:2).map(p=>r[p]).join(', '),s==='division'?r[reps[1]]:'']);
   };
   clubs().forEach(c=>add('club',c.id,c.name));areas().forEach(a=>add('area',a.code,a.code));
   if(!ad())add('division',div,div);
  }
  lines.push([],['Event','Level','Coverage','Date','Start','End','Time zone','City','Venue','Status','Chair','Chief judge','Venue ready','Judges ready','Contestants ready','Promotion ready']);
  for(const c of rows())lines.push([c.title,c.level,c.coverage,c.date||c.targetWindow,c.start,c.end,eventTimezoneInfo(c).alias,c.city,c.venue,c.status,c.chair,c.chiefJudge,...checks(c).map(([,ok])=>ok?'Yes':'No')]);
  const cell=v=>'"'+String(v??'').replace(/^\s*[=+\-@]/,"'$&").replace(/"/g,'""')+'"';
  downloadBlob('Division-G-contests-'+season()+'.csv','\ufeff'+lines.map(row=>row.map(cell).join(',')).join('\r\n'),'text/csv;charset=utf-8');
 }
 // Some embedded WebKit views can read pixels but return a null PNG blob.
 async function savePoster(canvas){
  const name='Division G - '+text(cat())+' winners.png';
  try{
   let blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
   if(!blob?.size){
    const {width:w,height:h}=canvas,stride=w*4;
    const pixels=canvas.getContext('2d').getImageData(0,0,w,h).data;
    const scan=new Uint8Array((stride+1)*h);
    for(let y=0;y<h;y++)scan.set(pixels.subarray(y*stride,(y+1)*stride),y*(stride+1)+1);
    const u32=n=>[n>>>24,n>>>16&255,n>>>8&255,n&255];
    // Zlib with stored blocks for views that lack CompressionStream.
    const bytes=new Uint8Array(6+scan.length+5*Math.ceil(scan.length/65535));
    bytes.set([120,1]);
    let offset=2,a=1,b=0;
    for(let start=0;start<scan.length;start+=65535){
     const block=scan.subarray(start,start+65535),n=block.length;
     bytes.set([Number(start+n===scan.length),n&255,n>>>8,~n&255,(~n>>>8)&255],offset);
     bytes.set(block,offset+5);offset+=5+n;
     for(const value of block){a=(a+value)%65521;b=(b+a)%65521}
    }
    bytes.set(u32((b<<16)|a),offset);
    function chunk(tag,data){
     const buf=new Uint8Array(data.length+12);
     buf.set(u32(data.length));buf.set(new TextEncoder().encode(tag),4);buf.set(data,8);
     let crc=-1;
     for(const value of buf.subarray(4,-4)){
      crc^=value;
      for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
     }
     buf.set(u32(~crc),buf.length-4);return buf;
    }
    blob=new Blob([new Uint8Array([137,80,78,71,13,10,26,10]),
     chunk('IHDR',[...u32(w),...u32(h),8,6,0,0,0]),chunk('IDAT',bytes),chunk('IEND',[])],{type:'image/png'});
   }
   if(!ad()&&user().role!=='member')downloadBlob(name,blob,'image/png');
  }catch{alert('Unable to save this poster. Please try another browser.')}
 }
 function poster(){
  const r=result('division',div);if(ad()||!held(r))return;
  show('Winners poster',`<canvas width="1080" height="1350" aria-label="${H(cat())} winners"></canvas><div class="ct-line"><small>Division placings · 1080 × 1350</small>${chip('png','Download PNG','','ct-good')}</div>`);
  const g=modal().querySelector('canvas').getContext('2d');
  const ink='#004165',wine='#772432',gold='#F2DF74';
  g.fillStyle=ink;g.fillRect(0,0,1080,1350);
  g.fillStyle=wine;g.beginPath();g.moveTo(0,0);g.lineTo(1080,0);g.lineTo(1080,225);g.lineTo(0,120);g.fill();
  g.fillStyle=gold;g.fillRect(72,461,126,7);
  function line(str,y,size,col='#ffffff',weight=600){
   g.fillStyle=col;
   do{g.font=`${weight} ${size--}px Montserrat, sans-serif`}while(g.measureText(str).width>928&&size>30);
   g.fillText(str,72,y,928);
  }
  line('DIVISION G     /     DISTRICT 87',94,34);
  line(cat(),328,72);line('Contest winners',410,58,gold);
  places.forEach((p,i)=>{
   if(!r[p])return;
   line(p.toUpperCase()+' PLACE',570+i*211,32,gold);
   line(r[p],658+i*211,68);
   g.fillStyle='rgba(255,255,255,.25)';g.fillRect(72,714+i*211,936,2);
  });
  line('TOASTMASTERS     /     '+season(),1260,32);
 }
 function click(e){
  const b=e.target.closest('[data-ct]');if(!b||user().role==='member')return;
  const {ct:k,id,scope,place}=b.dataset;
  if(k==='x'){modal().close();return}
  if(k==='category'){
   db.ui.activeContestCategory=CONTEST_CATEGORIES[+id];persistLocalState();draw();
   const now=$i('ctTop').querySelector('[aria-pressed=true]');now.focus({preventScroll:true});now.scrollIntoView({block:'nearest',inline:'nearest'});return
  }
  if(k==='plus'){openContest(null);return}
  if(k==='download'){download();return}
  if(k==='event'||k==='team'){
   const c=rows().find(x=>String(x.id)===id);if(!c)return;
   if(c.level!=='District'&&contestAllowed(c,user()))openContest(c.id,k==='team'?'team':'details');
   else show(c.title,`<p>${H([contestScheduleLabel(c),c.mode,c.venue,c.city,c.chair].filter(Boolean).join(' · '))}</p>${checks(c).map(([l,v])=>`<p>${l} · ${v?'Ready':'Pending'}</p>`).join('')}`);
   return
  }
  if(k==='expand'){opened=id;draw();return}
  if(k==='club'){
   if(!club(id))return;
   const q=clubContestEligibility(club(id));
   if(!q.eligible)show(club(id).name,`<p>Not in good standing · ${q.members} of ${q.minimum} members required.</p>`);
   else rank('club',id);
   return
  }
  if(k==='rank'){
   if(b.dataset.drag&&!place&&allowed(scope,id)){
    const r=result(scope,id);
    context={scope,id,category:cat(),name:b.dataset.drag};
    show(b.dataset.drag,`<small>${H(id)} · ${H(cat())}</small><div class="ct-place-pick">${places.map((p,i)=>chip('place',(i+1)+' · '+(r[p]?'Replace '+r[p]:'Place here'),p)).join('')}</div>`);
   }else rank(scope,id,place);
   return
  }
  if(k==='skip'){rank('division',div);return}
  if(k==='poster'){poster();return}
  if(k==='png'&&!ad()){savePoster(modal().querySelector('canvas'));return}
  if(!context||context.category!==cat()||!allowed(context.scope,context.id))return;
  const s=context.scope,key=context.id;
  if(k==='place'&&context.name){assign(s,key,id,context.name);modal().close();return}
 }
 ct760.draw=draw;
}
install760();
