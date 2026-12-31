// Keep a single live editor. Park it back in Community when leaving Tools,
// including when a role change takes a member back to the member workspace.
(()=>{
  const get=id=>document.getElementById(id);
  const screen=get('club-posters'), panel=get('communityPanelPoster');
  const preview=get('clubPosterPreview'), club=get('clubPosterClub');
  const quick=panel.querySelector('.poster-quick-panel-v393');
  const original=document.createComment('Community poster editor');
  panel.before(original);
  const member=()=>activeDashboardUser().role==='member';
  const tools=document.createElement('div');
  tools.id='posterTools768';
  tools.hidden=true;
  const icon=(id,label,path)=>`<button id="${id}768" type="button" class="ds-btn ds-m ds-ico ${id==='png'?'ds-pri':'ds-quiet'}" title="${label}" aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg></button>`;
  tools.innerHTML='<span id="feedback768" role="status"></span>'+
    icon('find','Search everything','M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0m-1 5 6 6')+
    icon('agenda','Open meeting in Agenda','M4 5h16v16H4z M8 3v4m8-4v4M4 10h16M8 14h8m-8 3h5')+
    icon('save','Save poster draft','M4 3h12l5 5v13H3V3z M8 3v6h8V3M7 21v-8h10v8')+
    icon('png','Download PNG','M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5');
  get('hdgTop').insertBefore(tools,get('hdgTop').querySelector('.hs-controls'));
  get('find768').onclick=()=>get('hdgFindFab')?.click();
  get('agenda768').onclick=()=>window.openPosterMeetingInAgenda();
  get('png768').onclick=()=>window.exportClubPosterPng();
  let clearMessage, saveSequence=0;
  get('save768').onclick=async()=>{
    const seq=++saveSequence;
    clearTimeout(clearMessage);
    get('feedback768').textContent='Saving…';
    window.posterLiveSyncV357(true);
    const last=window.__HELLO_DIVISION_G_LAST_SAVE__;
    const ok=last?.pending?await window.__HELLO_DIVISION_G_LAST_SAVE_PROMISE__:last?.ok;
    if(seq!==saveSequence)return;
    get('feedback768').textContent=!ok?'Save failed':last.queued?'Save queued':'Draft saved';
    clearMessage=setTimeout(()=>get('feedback768').textContent='',2600);
  };

  const setup=document.createElement('div');
  setup.id='setup768';
  setup.innerHTML=`<label for="choose768">Club</label><div class="club768"><i aria-hidden="true"></i><select id="choose768"></select></div>
    <div id="meeting768"></div><div id="online768" hidden></div>
    <div id="type768"></div><div id="design768" hidden>
    <span class="posterLabel">Design</span>
    <div id="gallery768"></div>
    <button type="button" class="posterFold" id="brand768" aria-controls="v484Palette v494Logo v498Brand" aria-expanded="false">Colours and logos</button></div>`;
  const bar=document.createElement('div');
  bar.id='format768';
  bar.innerHTML='<strong>Live preview</strong><span>1080 × 1350 px</span><b>4:5</b>';
  const contact=document.createElement('details');
  contact.id='contact768';
  contact.innerHTML='<summary>Registration and contact</summary><div></div>';
  const actions=document.createElement('div');
  actions.id='actions768';
  actions.innerHTML=icon('review','Review saved meeting changes','M4 10a8 8 0 1 1 2 8M4 4v6h6')+
    icon('reset','Start over','M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3M10 10v7m4-7v7');
  actions.querySelector('#review768').onclick=()=>window.posterGeneratorReloadDatabase();
  actions.querySelector('#reset768').onclick=()=>window.resetPosterGenerator();
  const parked=[];
  function move(node,dest){
    if(dest.contains(node))return;
    const mark=document.createComment('poster control');
    node.before(mark);
    parked.push(()=>mark.replaceWith(node));
    dest.append(node);
  }
  const choose=setup.querySelector('#choose768');
  choose.onchange=()=>{
    club.value=choose.value;
    club.dispatchEvent(new Event('change',{bubbles:true}));
  };
  const brandButton=setup.querySelector('#brand768');
  brandButton.onclick=e=>{
    const expanded=setup.classList.toggle('brandOpen');
    e.currentTarget.setAttribute('aria-expanded',String(expanded));
  };
  function refresh(){
    if(!screen.contains(panel))return;
    const selected=(db.clubs||[]).find(c=>String(c.id)===club.value);
    const options=Array.from(club.options,o=>{
      const c=(db.clubs||[]).find(x=>String(x.id)===o.value);
      if(!c)return new Option(o.text,o.value);
      const brand=calendarClubBrand(c.number);
      const local=/^G\d+$/i.test(c.area);
      const name=local?divisionMapShortName(c):c.name;
      const opt=new Option(name,o.value);
      if(local&&brand.known&&/^[\da-f]{6}$/i.test(brand.fill))opt.dataset.dot='#'+brand.fill;
      return opt;
    });
    choose.replaceChildren(...options);
    choose.value=club.value;
    setup.querySelector('i').style.backgroundColor=choose.selectedOptions[0]?.dataset.dot||'var(--ds-text-2)';
    get('meeting768').classList.toggle('canChoose',!get('clubPosterMeeting').disabled);
    const p=selected?publicClubProfile(selected):{};
    const s=db.ui.clubPosterGenerator||{};
    const online=[p.meetingMode||selected?.mode,s.formatLabel].some(mode=>/^online( only)?$/i.test(mode||''));
    panel.classList.toggle('online768',online);
    const link=get('online768');
    link.hidden=!online;
    const record=db.database?.meetingAgendaRecords?.find(r=>r.id===s.meetingRecordId);
    const url=[record?.meetingLink,p.meetingLink,p.onlineLinkText,s.venue,p.publicLocation,p.locationAddress].find(v=>/^https?:\/\//i.test(v));
    link.textContent='Online · ';
    if(url){
      const a=document.createElement('a');
      a.href=url;a.textContent=url;a.target='_blank';a.rel='noopener noreferrer';link.append(a);
    }else link.append('No meeting link listed');
    const series=get('v500Series');
    if(series&&!get('meeting768').contains(series))move(series,get('meeting768'));
    get('agenda768').disabled=get('clubPosterOpenAgendaBtn').disabled;
    get('save768').disabled=get('png768').disabled=!selected;
    const gallery=get('posterDesignChoicesV460');
    get('design768').hidden=!selected||!gallery;
    if(!gallery)return;
    move(gallery,get('gallery768'));
    // The renderer already scopes the list and supplies a live SVG for each design.
    // Keep its buttons and click handlers even for one design and the full gallery.
    const picker=get('v483Picker');
    if(picker){
      if(picker.nextElementSibling!==brandButton)picker.after(brandButton);
      picker.setAttribute('role','group');
      picker.setAttribute('aria-label','Design');
      const more=picker.querySelector('.v640-more');
      if(more){
        more.classList.add('posterFold');
        more.setAttribute('aria-expanded',String(!!s.v640ShowAllLayouts));
      }
    }
    const tones=gallery.querySelector('.v494-tone');
    if(tones){
      tones.classList.add('ds-seg');
      tones.setAttribute('role','group');
      tones.setAttribute('aria-label','Logo colour');
    }
    gallery.querySelectorAll('.v483-pick,.v484-sw,.v494-opt,[data-tone]').forEach(b=>{
      b.setAttribute('aria-pressed',String(b.matches('.active,.on')));
      const thumb=b.querySelector('.v483-thumb');
      if(thumb)thumb.setAttribute('aria-hidden','true');
    });
    gallery.querySelectorAll('.v484-sw').forEach(b=>b.setAttribute('aria-label',b.title));
    panel.querySelectorAll('input[type=checkbox]').forEach(x=>x.setAttribute('role','switch'));
  }
  const observer=new MutationObserver(refresh);
  function enter(){
    if(screen.contains(panel))return;
    screen.append(panel);
    quick.prepend(setup);
    preview.before(bar);
    quick.append(contact);
    panel.querySelector('.poster-generator-actions').before(actions);
    for(const id of ['clubPosterRegisterUrl','clubPosterContactName','clubPosterContactValue','clubPosterInstagram','clubPosterCta']){
      const field=get(id).parentElement;
      field.querySelector('label').htmlFor=id;
      move(field,contact.lastElementChild);
    }
    move(get('clubPosterMeeting').parentElement,get('meeting768'));
    move(get('clubPosterKind').parentElement,get('type768'));
    for(const id of ['clubPosterMeeting','clubPosterKind','clubPosterTitle','clubPosterSubtitle','clubPosterWordOfDay']){
      get(id).parentElement.querySelector('label').htmlFor=id;
    }
    observer.observe(preview,{childList:true});
  }
  function route(){
    const on=!screen.hidden&&!member();
    tools.hidden=!on;
    document.body.classList.toggle('posters768',on);
    if(on){
      if(!screen.contains(panel)){enter();window.renderPosterGenerator(true);refresh();}
    }else if(screen.contains(panel)){
      observer.disconnect();
      setup.querySelector('#design768').append(brandButton);
      panel.querySelector('.v494-tone')?.classList.remove('ds-seg');
      while(parked.length)parked.pop()();
      setup.remove();bar.remove();contact.remove();actions.remove();original.after(panel);
      panel.classList.remove('online768');
      if(activeCommunityPanel==='poster'&&!member())showCommunityPanel('events');
    }
  }
  // The scoped Community dispatcher calls the poster renderer with true.
  // Consume that request before the legacy visibility guard runs.
  const render=window.renderPosterGenerator;
  window.renderPosterGenerator=function(force){
    const requested=panel.classList.contains('active')||(screen.hidden&&screen.contains(panel));
    if(force===true&&activeCommunityPanel==='poster'&&requested&&!member()){
      panel.classList.remove('active');
      enter();
      history.replaceState(null,'','#club-posters');
      window._activateDashboardFromHash();
      route();
      const result=render.apply(this,arguments);
      refresh();
      return result;
    }
    return render.apply(this,arguments);
  };
  new MutationObserver(route).observe(screen,{attributes:true,attributeFilter:['hidden']});
  route();
})();
