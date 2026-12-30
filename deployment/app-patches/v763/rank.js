 function rank(scope,id,focus){
  if(!allowed(scope,id))return;
  const category=cat(),original=JSON.stringify(result(scope,id)),initial=JSON.parse(original),draft=JSON.parse(original);
  const items=pool(scope,id),area=scope==='club'?club(id).area:scope==='area'?id:'';
  const limit=scope==='club'?clubRepresentativeLimit(area):scope==='area'?areaRepresentativeLimit():2;
  const tone=a=>Number(String(a).slice(-1))||1;
  const badge=a=>`<span class="ab763" style="--area:var(--ds-area-${tone(a)},var(--ds-accent))">${H(a)}</span>`;
  const events=rows();
  const next=scope==='club'?events.find(c=>c.level==='Area'&&(c.area===area||parseAreas715(c.coverage).includes(area))):scope==='area'?events.find(c=>c.level==='Division'):null;
  const where=next?[next.title,next.mode!=='Online'&&next.city,next.date?date(next.date):(next.targetWindow||'date to be announced')].filter(Boolean).join(' · '):'';
  const goal=scope==='club'?`Top ${limit} go to the Area ${badge(area)} contest`:scope==='area'?`Top ${limit} go to the Division contest`:'1st goes to District 87 · 2nd is the backup';
  const initials=n=>String(n).split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase();
  const all=items.slice();
  for(const p of places)if(draft[p]&&!all.some(x=>x.name===draft[p]))all.unshift({name:draft[p],source:'Saved result'});
  const word=['First','Second','Third'];
  const form=document.createElement('form');
  form.id='podium760';
  form.innerHTML=`<div class="goal763" style="--area:var(--ds-area-${tone(area||1)},var(--ds-accent))">${icon('trophy')}<div><b>${goal}</b>${where?`<small>${H(where)}</small>`:''}</div></div>
  <section class="res763"><h3>Results</h3><div class="pod763">${places.map((p,i)=>`<div class="pr763" data-row="${i}">
   <span class="md763 m${i+1}" aria-hidden="true">${i+1}</span>
   <div class="who763">
    <select id="name760${i}" data-choose="${p}" hidden aria-label="${word[i]} place contestant"><option value="">No placement</option>${all.map(x=>`<option value="${H(x.name)}">${H(x.name)}</option>`).join('')}</select>
    <div class="got763"></div>
    <div class="find763"><input type="search" data-nosnap id="find763${i}" placeholder="Type a name" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="list763${i}" aria-label="${word[i]} place: type a name"><div class="list763" id="list763${i}" role="listbox" hidden></div></div>
   </div>
   <div class="ct-can"><select id="can760${i}" data-switch="Can go on" aria-label="${word[i]} place can go on"><option value="true">Yes</option><option value="false">No</option></select></div>
  </div>`).join('')}</div>
  <p class="help763">${icon('info')}<span>Switch off <b>Can go on</b> if a winner can't compete at the next contest. The next place then moves up.</span></p></section>`;
  const rowsEl=[...form.querySelectorAll('.pr763')];
  const blocked=p=>contestPlacementUnavailable(draft,p);
  const tag=(cls,text,ic)=>`<span class="tag763 ${cls}">${ic?icon(ic):''}${H(text)}</span>`;
  function label(p,i){
   if(blocked(p))return tag('out',"Can't go on",'x');
   const role=scope==='club'?clubContestAdvancementRole(draft,p,area):contestAdvancementRole(scope,draft,p);
   if(/^Advances/.test(role)){const t=scope==='club'?'Goes to Area':'Goes to Division';return tag('go',i>=limit?'Moves up · '+t:t,i>=limit?'up':'')}
   if(role==='District representative')return tag('go',i>0?'Moves up · Goes to District':'Goes to District',i>0?'up':'');
   if(role==='District backup')return tag('go',i>1?'Moves up · District backup':'District backup',i>1?'up':'');
   return draft[p]?tag('nx','Next in line'):'';
  }
  function paint(){
   places.forEach((p,i)=>{
    const row=rowsEl[i],name=draft[p]||'';
    row.querySelector('[data-choose]').value=name;
    row.querySelector('[data-switch]').value=String(!blocked(p));
    row.querySelector('.ct-can').hidden=!name;
    row.querySelector('.find763').hidden=!!name;
    const got=row.querySelector('.got763');got.hidden=!name;
    got.innerHTML=name?`<span class="av763" aria-hidden="true">${H(initials(name))}</span><span class="nm763"><b>${H(name)}</b>${label(p,i)}</span><button type="button" class="ds-btn ds-s ds-quiet ds-ico" data-unpick="${i}" title="Change ${word[i].toLowerCase()} place" aria-label="Change ${word[i].toLowerCase()} place">${icon('x')}</button>`:'';
    row.classList.toggle('adv763',!!name&&!blocked(p)&&/Goes to|backup/.test(got.textContent));
    const sw=row.querySelector('[role=switch]');
    if(sw){sw.setAttribute('aria-checked',String(!blocked(p)));sw.setAttribute('aria-label','Can go on · '+(name||word[i]+' place'))}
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
  const pick=(i,name)=>{const s=rowsEl[i].querySelector('[data-choose]');s.value=name;s.dispatchEvent(new Event('change',{bubbles:true}))};
  function list(i){
   const input=rowsEl[i].querySelector('input[type=search]'),box=rowsEl[i].querySelector('.list763');
   const q=normalized(input.value||'');
   const hits=all.filter(x=>!q||normalized(x.name).includes(q)||normalized(x.nickname||'').includes(q)).slice(0,8);
   box.innerHTML=hits.map((x,k)=>{
    const at=places.findIndex(p=>normalized(draft[p]||'')===normalized(x.name));
    return `<button type="button" role="option" data-pick="${H(x.name)}" ${at>=0?'disabled aria-disabled="true"':''} ${k===0&&at<0?'data-active':''}><span class="av763" aria-hidden="true">${H(initials(x.name))}</span><span>${H(x.name)}</span><small>${at>=0?['1st','2nd','3rd'][at]+' place':H(x.source||(x.nickname?x.nickname:'Member'))}</small></button>`;
   }).join('')||`<small class="none763">${items.length?'No member matches':'No eligible members yet'}</small>`;
   box.hidden=false;input.setAttribute('aria-expanded','true');
  }
  const shut=i=>{const b=rowsEl[i].querySelector('.list763');b.hidden=true;rowsEl[i].querySelector('input[type=search]').setAttribute('aria-expanded','false')};
  rowsEl.forEach((row,i)=>{
   const input=row.querySelector('input[type=search]'),box=row.querySelector('.list763');
   input.addEventListener('focus',()=>list(i));
   input.addEventListener('input',e=>{e.stopPropagation();list(i)});
   input.addEventListener('change',e=>e.stopPropagation());
   input.addEventListener('blur',()=>setTimeout(()=>shut(i),150));
   input.addEventListener('keydown',e=>{
    const opts=[...box.querySelectorAll('[data-pick]:not([disabled])')],at=opts.findIndex(o=>o.hasAttribute('data-active'));
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(box.hidden)list(i);const n=opts.length?(at+(e.key==='ArrowDown'?1:-1)+opts.length)%opts.length:-1;opts.forEach((o,k)=>o.toggleAttribute('data-active',k===n));opts[n]?.scrollIntoView({block:'nearest'})}
    else if(e.key==='Enter'){e.preventDefault();const o=opts[at]||opts[0];if(o){input.value='';shut(i);pick(i,o.dataset.pick)}}
    else if(e.key==='Escape'&&!box.hidden){e.preventDefault();e.stopPropagation();shut(i)}
   });
   box.addEventListener('mousedown',e=>e.preventDefault());
   box.addEventListener('click',e=>{const o=e.target.closest('[data-pick]:not([disabled])');if(!o)return;input.value='';shut(i);pick(i,o.dataset.pick)});
  });
  form.addEventListener('click',e=>{
   const b=e.target.closest('[data-unpick]');if(!b)return;
   const i=+b.dataset.unpick;pick(i,'');setTimeout(()=>rowsEl[i].querySelector('input[type=search]').focus(),0);
  });
  form.onchange=e=>{
   const row=rowsEl.indexOf(e.target.closest('.pr763')),p=places[row];if(!p)return;
   if(e.target.dataset.choose!==undefined)place(p,e.target.value);
   else if(e.target.hasAttribute('data-switch')){
    draft.unavailable??={};draft.unavailable[p]=e.target.value!=='true';
   }
   paint();
  };
  form.onsubmit=e=>{
   e.preventDefault();
   if(!allowed(scope,id)||category!==cat()||original!==JSON.stringify(result(scope,id))||
      places.some(p=>draft[p]&&draft[p]!==initial[p]&&!pool(scope,id).some(x=>x.name===draft[p]))){
    alert('The contest or eligible contestants changed. Reopen this sheet to review the latest results.');return;
   }
   hdSheet.close(true);
   if(!held(draft)&&held(initial))resetContestPodium(scope,id,category);
   else{
    for(const p of places)assign(scope,id,p,draft[p]||'');
    for(const p of places)if(draft[p]&&blocked(p)!==contestPlacementUnavailable(result(scope,id),p))
     toggleContestAdvancementAvailability(scope,id,category,p);
   }
  };
  paint();
  if(hdSheet.open({form,eyebrow:'Contests · '+(scope==='club'?'Club · '+area:scope==='area'?'Area · '+id:'Division'),
   title:scope==='club'?club(id).name:scope==='area'?'Area '+id+' contest':id,sub:category+' · '+(scope==='club'?'Club contest':scope==='area'?'Area contest':'Division contest'),
   saveLabel:'Save',focus:focus&&places.includes(focus)?'#find763'+places.indexOf(focus):'',
   clear:()=>{if(held(draft)&&confirm('Clear all three places and their availability? Save to apply.')){
    places.forEach(p=>place(p,''));paint();
   }}
  }))paint();
 }
