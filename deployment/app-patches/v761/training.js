function sessionTime761(t){
 const span=[t.start,t.end].map(x=>tliTimeValue(String(x||''))).filter(Boolean).join('–');
 return [span||'Time pending',t.timezone||eventTimezoneInfo(t).alias].filter(Boolean).join(' · ');
}
// The existing session editor retains its attendance, identity and supplementary-credit logic.
function planning761(s){
 const r=s.ready||{};
 const field=(id,label,value)=>F.text(id,label,value==null?'':String(value),{type:'number'});
 return F.sec('Readiness',F.text('island761','Island or region',s.island||'')+
 ['venue','registration','promotion'].map(k=>`<label class="ready761"><input type="checkbox" role="switch" id="r761${k}" ${r[k]?'checked':''}>${k[0].toUpperCase()+k.slice(1)} ready</label>`).join('')+
 field('train761','Trainers confirmed',r.trainers)+field('need761','Trainers needed',r.trainersNeeded))+
 F.sec('Registration',field('cap761','Places',s.places)+field('clubs761','Clubs with registrations',s.registeredClubs));
}
function read761(d,draft,t){
 const ready={...t?.ready};
 for(const [id,obj,key] of [['cap761',draft,'places'],['clubs761',draft,'registeredClubs'],['train761',ready,'trainers'],['need761',ready,'trainersNeeded']]){
  const raw=val(id);
  if($i(id).validity.badInput||raw!==''&&(!Number.isSafeInteger(+raw)||+raw<0))return invalid(d,'details',id,'Enter a whole number of zero or more.');
  if(raw!=='')obj[key]=+raw;else if((obj===draft?t:ready)?.[key]!=null)obj[key]=null;
 }
 for(const k of ['venue','registration','promotion'])if($i('r761'+k).checked||k in ready)ready[k]=$i('r761'+k).checked;
 if(Object.keys(ready).length)draft.ready=ready;
 return true;
}
const current761=()=>roundSuggest716(cspCalendarDate()).round==='tli1'?1:2;
const tr={round:current761(),area:'',type:'All',q:'',id:'',more:false};
const round761of=t=>Number((window.round761?.(t)||roundOf(t)||'').slice(-1));
const covers761=(t,a)=>!a||!areasOf(t.areas).length||areasOf(t.areas).includes(a);
function focus761(t){
 tr.id=t.id;tr.round=round761of(t)||tr.round;
 if(!covers761(t,tr.area))tr.area='';
 tr.type='All';tr.q='';tr.more=true;
}
const small761=()=>matchMedia('(max-width: 820px)').matches;
const paths761={
 plus:'M12 5v14M5 12h14',close:'M5 5l14 14M19 5L5 19',
 edit:'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4',
 cal:'M4 5h16v15H4zM8 3v4m8-4v4M4 10h16M9 15h6m-3-3v6',
 ig:'M8 3h8q5 0 5 5v8q0 5-5 5H8q-5 0-5-5V8q0-5 5-5M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M17 7h.1',
 menu:'M5 12h.3m6.7 0h.3m6.7 0h.3'
};
function action761(k,label,disabled=false){
 return `<button type="button" class="ds-btn ds-m ds-ico ${k==='plus'?'ds-pri':'ds-quiet'}" data-do="${k}" title="${label}" aria-label="${label}" ${disabled?'disabled':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths761[k]}" stroke-width="${k==='menu'?4:1.8}"/></svg></button>`;
}
function seg761(key,items){
 return `<div class="ds-seg" role="group" aria-label="${key}">${items.map(([k,l])=>`<button type="button" data-do="${key}" data-val="${H(k)}" aria-pressed="${tr[key]===k}">${H(l)}</button>`).join('')}</div>`;
}
function board761(clubs){
 const officers=new Map(),bare=x=>String(x||'').replace(/^0+/,'');
 for(const o of db.officerRecords||[]){
  const k=bare(o.clubNumber);if(!officers.has(k))officers.set(k,[]);officers.get(k).push(o);
 }
 return clubs.map(c=>({c,n:tliOfficeCount(officers.get(bare(c.number))||[],'tli'+tr.round)}));
}
const achieved761=rows=>rows.filter(x=>x.n>=4).length;
function goals761(rows){
 return `<section class="goal761"><b>Training goal · 4 officers per club this round</b><small>From the Officers tab</small>
 ${[...new Set(rows.map(x=>x.c.area))].sort().map(a=>{
  const group=rows.filter(x=>x.c.area===a),tone=Number(String(a).slice(-1))||1;
  return `<div class="area761"><strong style="--area:var(--ds-area-${tone},var(--ds-accent))">${H(a||'—')}</strong><div>${group.map(({c,n})=>{
   const label=H(c.name+' · '+n+' officer roles trained. Open officers');
   return `<button class="seat761 ${n>=4?'ok':n?'some':'none'}" data-do="club" data-val="${H(c.number)}" title="${label}" aria-label="${label}"></button>`;
  }).join('')}</div><b>${achieved761(group)} / ${group.length}</b></div>`;
 }).join('')||'<small>No clubs in this area.</small>'}
 <small class="key761"><i class="ok"></i>4+ trained <i class="some"></i>1–3 trained <i class="none"></i>None yet</small></section>`;
}
const pill761=t=>`<span class="pill761 ${({Completed:'done',Cancelled:'bad',Postponed:'warn','Registration open':'done'})[t.status]||''}">${H(t.status||'Planned')}</span>`;
function detail761(t,clubs){
 if(!t)return '<h2>No matching sessions</h2>'+goals761(board761(clubs));
 const r=t.ready||{},online=t.mode==='Online',link=String(t.venue||'').trim();
 const place=online?(/^https?:\/\/[^\s]+$/i.test(link)?`<a href="${H(link)}" target="_blank" rel="noopener noreferrer">Join online</a>`:'Online · link pending'):H(tliLocationLabel(t)+' · '+(t.mode||'In-person'));
 const count=roleClubs().filter(c=>covers761(t,c.area)).length;
 const flag=(k,l,ok)=>`<span class="${ok?'done':''}" title="${k} · ${ok?'ready':'pending'}">${ok?'✓':'○'} ${H(l)}</span>`;
 const round=round761of(t),lead=String(t.lead||'').trim();
 return `<div class="line761"><small class="eye761">${H(t.type)} · ${round?'Round '+round:'Other'} · ${H(tliCountdownLabel(t))}</small>${small761()?action761('close','Close session'):''}</div>
 <div class="line761"><h2>${H(t.name)}</h2>${pill761(t)}</div>
 <div>${H(pretty(t.date)||'Date pending')} · ${H(sessionTime761(t))}</div><div>${place}</div>
 <div class="line761"><div>${H(t.areas||'All areas')} · ${count} clubs ${lead?` · <b title="${H(lead)}">${H(lead.split(/\s+/).map(x=>x[0]).slice(0,2).join(''))}</b> lead`:''}</div>
 <div class="tools761">${action761('cal','Add to calendar (.ics)',!t.date)}${action761('ig','Make an IG post',!t.date)}${action761('edit','Edit session')}${action761('menu','More session actions')}</div></div>
 <div class="menu761" hidden>${[['Completed','Mark done'],['Postponed','Postpone'],['Cancelled','Cancel session'],['delete','Delete']].map(([v,l])=>`<button data-do="status" data-val="${v}">${l}</button>`).join('')}</div>
 <div class="flags761"><b>Ready?</b>${flag('Venue','Venue',r.venue)}${flag('Trainers','Trainers '+(r.trainers??0)+'/'+(r.trainersNeeded??'–'),r.trainersNeeded>0&&r.trainers>=r.trainersNeeded)}${flag('Registration','Registration',r.registration)}${flag('Promotion','Promotion',r.promotion)}</div>
 <div class="stats761"><div>Registered<strong>${H(t.registered??0)} / ${H(t.places??'–')} <small>places</small></strong></div><div>Clubs with someone registered<strong>${H(t.registeredClubs??'–')} / ${count}</strong></div></div>
 <button class="att761" data-do="attendance">Officers trained · ${H(t.officers??0)} <small>${t.status==='Completed'?H(t.attendance??0)+' attended · '+H(t.clubs??0)+' clubs represented':'Enter after the session'} ›</small></button>
 ${goals761(board761(clubs))}
 <section><b>Notes and follow-up</b><div class="notes761">${H(t.notes||'No notes yet.')}</div></section>`;
}
function renderTlisV663(){
 const root=$i('tli');if(!root)return;
 const fixed=reconcileTliDatabaseV252();if(fixed){saveData();$i('tliDataNotice').textContent='Duplicate sessions merged and saved.';$i('tliDataNotice').hidden=false;}
 let top=$i('top761');
 if(!top){
  top=document.createElement('div');top.id='top761';
  const bar=$i('hdgTop');if(bar)bar.insertBefore(top,bar.querySelector('.hs-controls'));else root.prepend(top);
  top.onclick=root.onclick=click761;
  $i('phone761').onclose=()=>{if(!$i('phone761').open)$i('phone761').replaceChildren()};
  root.addEventListener('click',e=>{
   if(!e.target.closest('[data-do="menu"]'))root.querySelectorAll('.menu761').forEach(m=>m.hidden=true);
  });
  $i('find761').oninput=e=>{tr.q=e.target.value;renderTlisV663()};
  new MutationObserver(renderTlisV663).observe(root,{attributes:true,attributeFilter:['hidden']});
  window.addEventListener('resize',()=>{if(!root.hidden)renderTlisV663()});
  root.addEventListener('keydown',e=>{if(e.key==='Escape')root.querySelectorAll('.menu761').forEach(m=>m.hidden=true)});
 }
 top.hidden=root.hidden;document.body.classList.toggle('on761',!root.hidden);
 const phone=$i('phone761');
 if(root.hidden||!small761())phone.close();
 if(root.hidden){$i('panel761').replaceChildren();$i('rows761').replaceChildren();phone.replaceChildren();return;}
 const locked=user().role==='area-director';
 if(locked)tr.area=user().area;
 const areas=roleScopedAreas().map(x=>x.code);
 if(!areas.includes(tr.area)&&!locked)tr.area='';
 const clubs=roleClubs().filter(c=>!tr.area||c.area===tr.area);
 const all=roleScopedTlis().filter(t=>covers761(t,tr.area)).sort(byDate);
 const current=all.filter(t=>round761of(t)===tr.round);
 const planned=current.filter(t=>!['Completed','Cancelled','Postponed'].includes(t.status));
 const next=planned.find(t=>t.date&&taskDaysUntil(t.date)>=0);
 const other=all.filter(t=>round761of(t)===3-tr.round&&t.status!=='Cancelled').reduce((a,t)=>a+num(t.officers),0);
 top.innerHTML=`<div class="switch761">${seg761('round',[1,2].map(i=>[i,'Round '+i+' · '+(i===current761()?'now':i<current761()?'done':'next')]))}${locked?H(tr.area):seg761('area',[['','All areas'],...areas.map(x=>[x,x])])}</div>${action761('plus','Add a TLI session')}`;
 $i('sum761').innerHTML=`<span>Next · <b>${next?H([pretty(next.date),next.name,next.mode!=='Online'&&next.city&&!norm(next.name).includes(norm(next.city))?next.city:''].filter(Boolean).join(' · ')):'Nothing scheduled'}</b></span><span><b>${planned.length}</b> sessions planned</span><span><b>${achieved761(board761(clubs))} of ${clubs.length}</b> clubs have 4+ officers trained</span><span><b>${other}</b> officer attendances in Round ${3-tr.round}</span>`;
 const input=$i('find761');if(input.value!==tr.q)input.value=tr.q;
 const match=all.filter(t=>(!round761of(t)||round761of(t)===tr.round)&&norm([t.name,t.city,t.venue].join(' ')).includes(norm(tr.q)));
 const type=(t,k)=>k==='All'||String(t.type).startsWith(k);
 $i('chips761').innerHTML=seg761('type',['All','Main','Supplementary'].map(k=>[k,k+' '+match.filter(t=>type(t,k)).length]));
 const rows=match.filter(t=>type(t,tr.type)),past=t=>['Completed','Cancelled'].includes(t.status);
 const upcoming=rows.filter(t=>!past(t)&&round761of(t)),done=rows.filter(t=>past(t)&&round761of(t)).reverse(),misc=rows.filter(t=>!round761of(t));
 const chosen=rows.find(t=>t.id===tr.id)||upcoming.find(t=>t===next)||upcoming[0]||done[0]||misc[0];
 tr.id=chosen?.id||'';
 const group=(label,list,limit=false)=>!list.length?'':`<div class="head761">${label} · ${list.length}</div>`+list.slice(0,limit&&!tr.more?3:list.length).map(t=>{
  const dt=String(t.date||'').split('-');
  return `<button class="row761" data-do="pick" data-val="${H(t.id)}" aria-pressed="${chosen===t}"><span class="date761">${H(dt[2]||'–')}<small>${MONTHS[+dt[1]-1]||'TBD'}</small></span><span><b>${H(t.name)}</b><small>${H((past(t)?(t.officers||0)+' trained':sessionTime761(t))+' · '+(t.areas||'All areas'))}</small></span>${pill761(t)}</button>`;
 }).join('')+(limit&&list.length>3?`<button class="older761" data-do="more">${tr.more?'Show fewer':(list.length-3)+' older sessions · Show'}</button>`:'');
 $i('rows761').innerHTML=group('Round '+tr.round+' · Coming up',upcoming)+group('Done',done,true)+group('Other sessions',misc)||'<div class="head761">No matching sessions</div>';
 const detail=detail761(chosen,clubs);
 $i('panel761').innerHTML=detail;
 if(phone.open)phone.innerHTML=detail;else phone.replaceChildren();
 if(!small761()){
  const split=root.querySelector('.split761');
  const offset=split.getBoundingClientRect().top+window.scrollY;
  split.style.setProperty('--fit761',Math.max(450,innerHeight-offset-24)+'px');
 }
}
function click761(e){
 const b=e.target.closest('[data-do]');if(!b)return;
 const {do:k,val:v}=b.dataset,phone=$i('phone761');
 if(k==='close'){phone.close();return}
 if(k==='plus'){openTliEditorNew();return}
 if(['round','area','type'].includes(k)){tr[k]=k==='round'?+v:v;tr.id='';tr.more=false;}
 if(k==='pick')tr.id=v;
 if(['round','area','type','pick'].includes(k))$i('panel761').scrollTop=0;
 if(k==='more')tr.more=!tr.more;
 if(k==='club'){phone.close();window.hdDirSelect('officers',v);return}
 const t=roleScopedTlis().find(x=>x.id===tr.id);
 if(t){
  if(k==='menu'){const m=b.closest('#phone761,#panel761').querySelector('.menu761');m.hidden=!m.hidden;b.setAttribute('aria-expanded',String(!m.hidden));return}
  if(k==='edit'||k==='attendance'){openTli(t.id,k==='edit'?'details':'attendance');return}
  if(k==='cal'){downloadCommunityEvent('TLI',t.id);return}
  if(k==='ig'){
   phone.close();location.hash='ig-schedule';window._activateDashboardFromHash?.();
   $i('igScheduleDate').value=t.date;window.igScheduleDateChanged(t.date);return
  }
  if(k==='status'){
   if(v==='delete'){deleteTli(t.id);if(!db.tlis.includes(t))phone.close();return}
   if(!['Completed','Postponed','Cancelled'].includes(v)||v==='Cancelled'&&!confirm('Cancel this session?'))return;
   t.status=v;updateOfficerCounts();saveData();render();
  }
 }
 renderTlisV663();
 if(['round','type','area','pick','more'].includes(k)){
  const group=$i(k==='round'||k==='area'?'top761':'tli');
  [...group.querySelectorAll('[data-do]')].find(x=>x.dataset.do===k&&x.dataset.val===v)?.focus({preventScroll:true});
 }
 if(k==='pick'&&small761()){phone.innerHTML=$i('panel761').innerHTML;phone.showModal();phone.scrollTop=0;}
}
