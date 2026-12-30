
  const root=$id('ig-schedule'),tools=$id('igTools762'),studio=$id('ig762');
  const excluded=new Set(),key=r=>JSON.stringify([r.date,r.id,r.kind,r.time,r.clubNumber,r.title]);
  function exported(action){
   const buttons=tools.querySelectorAll('[data-act762=png],[data-act762=all]');
   buttons.forEach(b=>b.disabled=true);
   $id('saved762').textContent='Preparing download…';
   Promise.resolve(action()).finally(()=>{
    $id('saved762').textContent='';
    buttons.forEach(b=>b.disabled=!collect().length);
   });
  }
  function collect(){return available762().filter(r=>!excluded.has(key(r)))}
  const designs={modern:'Modern',editorial:'Editorial',midnight:'Midnight',mosaic:'Mosaic'};
  const earlier={original:'Original cream',design2:'Holiday Burgundy',design3:'Royal Blue',design4:'Maroon Classic'};
  const paths={copy:'M9 9h11v12H9zM15 6V3H4v12h2',all:'M6 16H3V3h13v3M8 8h13v13H8zM10 18l4-4 2 2 2-2 2 2',png:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7'};
  const icon=(k,label,disabled=false,primary=false)=>`<button type="button" class="ds-btn ds-m ${primary?'ds-pri':'ds-ico ds-quiet'}" title="${label}" aria-label="${label}" data-act762="${k}" ${disabled?'disabled':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}"/></svg>${primary?label:''}</button>`;
  const group=(k,options,val)=>`<div class="ds-seg" role="group" aria-label="${k}">${Object.entries(options).map(([v,l])=>`<button type="button" data-group762="${k}" data-value="${v}" aria-pressed="${v===val}">${l}</button>`).join('')}</div>`;
  const check=(k,val,label,on)=>`<label class="igChoice"><input type="checkbox" data-field762="${k}" value="${xml(val)}" ${on?'checked':''}><span>${xml(label)}</span></label>`;
  const list=(items)=>Object.entries(items).map(([v,l])=>`<button type="button" data-group762="preset" data-value="${v}" aria-pressed="${state.preset===v}"><span>${l}</span></button>`).join('');
  function refillClubFilter(){
   const clubs=scopeClubRows(),sel=state.selectedClubs,q=norm($id('search762').value);
   const picked=c=>!sel||sel.some(x=>norm(x)===norm(c.number));
   const n=clubs.filter(picked).length;
   $id('clubs762').querySelector('summary').textContent=(!sel?'All '+n:n+' of '+clubs.length)+' clubs';
   const show=clubs.filter(c=>!q||norm(c.name).includes(q));
   $id('options762').innerHTML=check('all','all','All clubs',!sel||!!n&&n===clubs.length)+
    (show.map(c=>check('club',c.number,c.name,picked(c))).join('')||'<small>No matching clubs</small>');
  }
  function visible(){
   const on=!root.hidden&&activeDashboardUser()?.role!=='member';
   tools.hidden=!on;studio.hidden=!on;document.body.classList.toggle('igActive762',on);return on;
  }
  function paint(){
   const active=visible();
   const before=document.activeElement;
   const focus=before?.dataset?.field762?[before.dataset.field762,before.value]:null;
   const top=$id('hdgTop');if(top&&tools.parentElement!==top)top.insertBefore(tools,top.querySelector('.hs-controls'));
   if(!tools.children.length){
    tools.innerHTML=`<div id="period762"></div><label class="igDate"><span></span><input type="date" id="igScheduleDate" aria-label="Reference date"></label><small>From the Division G calendar</small>${icon('copy','Copy caption')}${icon('all','Export all pages (PNG)')}${icon('png','Export PNG',false,true)}`;
    $id('copy762').innerHTML=icon('copy','Copy caption');
   }
   if(!active)return;
   $id('period762').innerHTML=state.mode==='schedule'?group('period',{week:'This week',month:'This month'},state.period):`<strong>${state.mode==='calendar'?'This month':'Next 28 days'}</strong>`;
   $id('igScheduleDate').value=state.date;
   tools.querySelector('.igDate span').textContent=parse(state.date).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'});
   $id('mode762').innerHTML=group('mode',{schedule:'Schedule list',calendar:'Calendar',upcoming:'Upcoming'},state.mode);
   const one=/^G\d$/.test(state.scope);
   $id('scope762').innerHTML=group('scope',{division:'Division G',bali:'Bali',area:'One Area'},one?'area':state.scope);
   $id('areas762').innerHTML=one?group('scope',{G1:'G1',G2:'G2',G3:'G3',G4:'G4'},state.scope):'';
   const title=$id('igSchedulePostTitle');
   if(before!==title)title.value=state.postTitle;
   title.placeholder=scopeTitle()+' · '+(state.mode==='upcoming'?'Upcoming':state.mode==='calendar'||state.period==='month'?'This month':'This week');
   refillClubFilter();
   const options=[[state.mode==='upcoming'?'upcomingIncludeMeetings':'includeMeetings','Regular club meetings'],['includeSpecial','Special and community events'],['includeOps','TLI and contests'],['showTheme','Meeting themes when known'],['useClubColors','Use club colours']];
   $id('flags762').innerHTML=options.map(([k,l])=>check('flag',k,l,state[k])).join('');
   $id('looks762').innerHTML=list(designs);
   $id('older762').querySelector('div').innerHTML=list(earlier);
   $id('ratio762').innerHTML=group('ratio',{'4:5':'4:5 post','1:1':'1:1 square'},state.ratio);
   const rows=available762(),selected=rows.filter(r=>!excluded.has(key(r))),p=pages(selected),n=selected.length;
   state.page=Math.min(Math.max(state.page||0,0),p.length-1);
   $id('igSchedulePreview').innerHTML=n?generatedSvg(p[state.page],state.page,p.length,n):'<p>No events selected. Adjust the date, scope or checklist.</p>';
   $id('igScheduleCaption').textContent=caption(selected);
   $id('count762').textContent='In this post · '+n;
   $id('events762').innerHTML=rows.map(r=>check('item',key(r),parse(r.date).toLocaleDateString('en-GB',{weekday:'short',day:'numeric'})+' · '+displayTitle(r),!excluded.has(key(r)))).join('')||'<small>No matching events</small>';
   $id('pages762').innerHTML=icon('prev','Previous page',!state.page)+(p.length<9?p.map((_,i)=>`<i class="${i===state.page?'on':''}"></i>`).join(''):'')+icon('next','Next page',state.page>=p.length-1)+`<small>Page ${state.page+1} of ${p.length}</small>`;
   tools.querySelectorAll('[data-act762=png],[data-act762=all]').forEach(b=>b.disabled=!n);
   $id('saved762').textContent='';
   if(focus)[...studio.querySelectorAll('[data-field762]')].find(x=>x.dataset.field762===focus[0]&&x.value===focus[1])?.focus({preventScroll:true});
  }
  function action762(e){
   const b=e.target.closest('button');if(!b||!visible())return;
   const {group762:g,value:v,act762:k}=b.dataset;
   if(g){
    if(g==='scope')window.igScheduleScopeChanged(v==='area'?(/^G\d$/.test(state.scope)?state.scope:'G1'):v);
    else update(()=>{state[g]=v});
    document.querySelector(`[data-group762="${g}"][data-value="${v}"]`)?.focus({preventScroll:true});
   }
   if(k==='prev'||k==='next')window.changeIgSchedulePage(k==='prev'?-1:1);
   if(k==='png')exported(window.exportIgSchedulePng);
   if(k==='all')exported(window.exportAllIgSchedulePng);
   if(k==='copy')window.copyIgScheduleCaption();
  }
  for(const host of [studio,tools])host.addEventListener('click',action762);
  tools.addEventListener('change',e=>{if(e.target.value)window.igScheduleDateChanged(e.target.value);else paint()});
  $id('igSchedulePostTitle').oninput=e=>window.igSchedulePostTitleChanged(e.target.value);
  $id('search762').oninput=refillClubFilter;
  studio.addEventListener('change',e=>{
   const {value:v,checked:on,dataset:{field762:k}}=e.target;
   if(k==='all')window.igMultiClubAllChangedV386(on);
   if(k==='club')window.igMultiClubChangedV386(v,on);
   if(k==='flag'&&v==='useClubColors')window.igClubColorsChangedV430(on);
   else if(k==='flag')update(()=>{state[v]=on});
   if(k==='item')update(()=>{if(on)excluded.delete(v);else excluded.add(v)});
  });
  new MutationObserver(paint).observe(root,{attributes:true,attributeFilter:['hidden']});
