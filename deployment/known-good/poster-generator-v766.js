/* Known-good club poster generator code, taken from the v766 leader app (30 Dec 2026), when it worked.
 * Restore from here if a later version breaks it. Pieces are in the order they appear in the app:
 * top-level functions and the app's named <script> blocks.
 * Changed for the public repository: embedded pictures are replaced by REMOVED_IMAGE, saved
 * officer details and emails are removed, and people's names are made up. Put those back from
 * the app when restoring. */

/* ===== function clubPosterCode ===== */
function clubPosterCode(c,p=publicClubProfile(c)){
  return p.posterCode || p.calendarBrand?.shortName || p.calendarShortName || String(c.name||'Club').split(/\s+/).filter(Boolean).slice(0,3).map(x=>x[0]).join('').toUpperCase();
}

/* ===== function clubPosterBrand ===== */
function clubPosterBrand(c,p=publicClubProfile(c)){
  const b=p.calendarBrand||{};
  const fill=String(b.fill||'315F9D').replace('#','').toUpperCase();
  const ink=String(b.text||'FFFFFF').replace('#','').toUpperCase();
  const accent=String(b.accent||fill).replace('#','').toUpperCase();
  return {fill,ink,accent};
}

/* ===== function clubPosterStyleAttr ===== */
function clubPosterStyleAttr(c,p=publicClubProfile(c)){
  const b=clubPosterBrand(c,p);
  return `style="--poster-brand:#${esc(b.fill)};--poster-brand-ink:#${esc(b.ink)};--poster-accent:#${esc(b.accent)}"`;
}

/* ===== function clubPosterContact ===== */
function clubPosterContact(c,p=publicClubProfile(c)){
  if(p.instagram){
    return {icon:'instagram',label:'Instagram account',value:p.instagram,detail:'Club social account'};
  }
  if(p.phone){
    return {icon:'phone',label:'Public contact',value:p.phone,detail:'Contact from the offline TI snapshot'};
  }
  return {icon:'link',label:'Toastmasters directory',value:`Club #${hdgClubNo(c.number)}`,detail:'Official public club listing'};
}

/* ===== script v321-ig-poster-lifecycle-fix ===== */
(function(){
  function igPageActiveV321(){
    const page=document.getElementById('ig-schedule');
    return !!(page && !page.hidden && page.classList.contains('active'));
  }
  function renderLeaderPosterV321(){
    if(!igPageActiveV321()) return;
    const panel=document.getElementById('communityPanelIgPost');
    if(panel) panel.style.removeProperty('display');
    try{
      if(typeof renderIgScheduleGenerator==='function') renderIgScheduleGenerator();
    }catch(err){
      console.error('IG Schedule render failed:',err);
      const preview=document.getElementById('igSchedulePreview');
      if(preview) preview.innerHTML='<div class="ig-empty-preview">Poster generator could not render. Reopen IG Schedule or reload the app.</div>';
    }
  }

  // Community navigation must only toggle panels that actually live inside #community.
  if(typeof showCommunityPanel==='function' && !showCommunityPanel.__v321Scoped){
    showCommunityPanel=function(panel){
      activeCommunityPanel=panel;
      document.querySelectorAll('#community .community-tabs button').forEach(b=>b.classList.toggle('active',b.dataset.communityPanel===panel));
      document.querySelectorAll('#community .community-panel').forEach(p=>p.classList.toggle('active',p.id===`communityPanel${panel[0].toUpperCase()+panel.slice(1)}`));
      if(panel==='meetingTools'){renderMeetingToolsMeetingSelector();renderAgendaMeetingTools(communityAgendaCurrentRecord());}
      if(panel==='district87')initDistrict87Explorer();
    };
    showCommunityPanel.__v321Scoped=true;
  }

  const leaderLink=document.getElementById('leaderIgScheduleNav');
  leaderLink?.addEventListener('click',()=>setTimeout(renderLeaderPosterV321,0));
  window.addEventListener('hashchange',()=>setTimeout(renderLeaderPosterV321,0));
  document.addEventListener('DOMContentLoaded',()=>setTimeout(renderLeaderPosterV321,0));

  // render() may redraw Community after the poster page has already been selected.
  if(typeof render==='function' && !render.__v321IgWrapped){
    const oldRender=render;
    render=function(){
      const out=oldRender.apply(this,arguments);
      setTimeout(renderLeaderPosterV321,0);
      return out;
    };
    render.__v321IgWrapped=true;
  }

  window.posterMakerHealthV321=function(){
    const page=document.getElementById('ig-schedule');
    const panel=document.getElementById('communityPanelIgPost');
    const preview=document.getElementById('igSchedulePreview');
    let rows=null,error='';
    try{ rows=typeof igScheduleFilteredRows==='function'?igScheduleFilteredRows():null; }catch(e){ error=String(e?.message||e); }
    return {
      pageExists:!!page,
      panelExists:!!panel,
      previewExists:!!preview,
      standalonePanel:!!panel && !panel.classList.contains('community-panel'),
      rowCount:Array.isArray(rows)?rows.length:null,
      error
    };
  };
})();

/* ===== script v346-poster-generator-script ===== */
(function(){
  const POSTER_TEMPLATE_LIBRARY={
    hero:{label:'Hero Concept',description:'Theme-led posters with a strong visual metaphor. Best when the concept or the emotional hook is the main selling point.',variants:[['hero-spotlight','Spotlight Hero'],['hero-story','Story Illustration'],['hero-object','Object Metaphor']]},
    structured:{label:'Structured Event Flyer',description:'Information-rich layouts for clubs that need clear event details, fees, contacts and registration cues.',variants:[['structured-grid','Grid Flyer'],['structured-column','Info Column'],['structured-campaign','Campaign Flyer']]},
    editorial:{label:'Minimal Editorial',description:'Airy layouts with strong typography and less clutter. Great for Bali Speakers Club-style posters.',variants:[['editorial-airy','Airy Editorial'],['editorial-split','Split Editorial'],['editorial-headline','Headline Focus']]},
    community:{label:'Community / Soft Illustrated',description:'Friendly, warm and softer posters that feel welcoming rather than corporate.',variants:[['community-soft','Soft Community'],['community-watercolor','Watercolor Mood'],['community-lifestyle','Lifestyle Invite']]},
    speaker:{label:'Speaker / Featured Session',description:'Layouts that give a host, featured speaker or education session a clear place in the hierarchy.',variants:[['speaker-portrait','Speaker Portrait'],['speaker-session','Session Spotlight'],['speaker-duo','Dual Speaker']]},
    branded:{label:'Club Branded Promo',description:'Club identity-forward posters that feel like a recurring house style or campaign asset.',variants:[['branded-bold','Bold Promo'],['branded-ribbon','Ribbon Promo'],['branded-classic','Classic Club Promo']]}
  };
  const POSTER_FAMILY_ORDER=['hero','structured','editorial','community','speaker','branded'];
  const POSTER_FIELDS=[
    ['Club','clubId'],['Kind','kind'],['Family','family'],['Preset','preset'],['Title','title'],['Subtitle','subtitle'],['Theme','theme'],['WordOfDay','wordOfDay'],['Pronunciation','pronunciation'],['Definition','definition'],['MeetingNumber','meetingNumber'],['FormatLabel','formatLabel'],['Date','date'],['Time','time'],['EndTime','endTime'],['Venue','venue'],['Cta','cta'],['RegisterUrl','registerUrl'],['Description','description'],['Footer','footer'],['Fee','fee'],['DressCode','dressCode'],['SpeakerName','speakerName'],['SpeakerRole','speakerRole'],['ContactName','contactName'],['ContactValue','contactValue'],['Instagram','instagram'],['BadgeText','badgeText'],['SecondaryBrandLine','secondaryBrandLine'],['LocationNote','locationNote'],['Logo','logo']
  ];

  function posterInitialState(){
    return {clubId:'',kind:'',family:'',preset:'',title:'',subtitle:'',theme:'',wordOfDay:'',pronunciation:'',definition:'',meetingNumber:'',formatLabel:'',date:'',time:'',endTime:'',venue:'',cta:'',registerUrl:'',description:'',footer:'',fee:'',dressCode:'',speakerName:'',speakerRole:'',contactName:'',contactValue:'',instagram:'',badgeText:'',secondaryBrandLine:'',locationNote:'',logo:'',ratio:'4:5',backgroundImage:'',backgroundImageName:'',backgroundTint:'0.62'};
  }
  function posterState(){
    db.ui=db.ui||{};
    if(!db.ui.posterGeneratorV354BlankMigrated){
      db.ui.posterGeneratorV354BlankMigrated=true;
      db.ui.clubPosterGenerator=posterInitialState();
      try{ if(typeof persistLocalState==='function') setTimeout(()=>persistLocalState(),0); }catch(_){}
    }
    db.ui.clubPosterGenerator=Object.assign(posterInitialState(),db.ui.clubPosterGenerator||{});
    return db.ui.clubPosterGenerator;
  }
  function posterSortedClubs(){
    return [...(typeof roleClubs==='function'?roleClubs():db.clubs||[])].sort((a,b)=>String(a.area||'').localeCompare(String(b.area||''))||String(a.name||'').localeCompare(String(b.name||'')));
  }
  function posterClubById(id){ return (db.clubs||[]).find(c=>String(c.id)===String(id)); }
  function posterPurposeName(kind){ return ({meeting:'Regular Meeting','open-house':'Open House',special:'Special Event',membership:'Membership / Join Us',networking:'Networking Event',speaker:'Speaker / Featured Session'})[kind]||'Not selected'; }
  function posterLogoName(id){ return ({toastmastersPosterGlobe:'Official globe · transparent',toastmastersPosterWordmarkColor:'Since 1924 · transparent color',toastmastersPosterWordmarkReverse:'Since 1924 · transparent white'})[id]||'Not selected'; }
  function posterFamilyMeta(id){ return id&&POSTER_TEMPLATE_LIBRARY[id]?POSTER_TEMPLATE_LIBRARY[id]:null; }
  function posterVariantList(family){ return posterFamilyMeta(family)?.variants||[]; }
  function posterVariantName(family,preset){ const item=posterVariantList(family).find(v=>v[0]===preset); return item?item[1]:'Not selected'; }
  function posterArtDirectionForClub(club){
    const name=String(club?.name||'').toLowerCase();
    if(/surabaya toastmasters/.test(name)) return {fill:'8C2633',accent:'F0D27A',family:'structured',preset:'structured-grid',style:'Crimson editorial system',tone:'Formal · information-rich · repeatable'};
    if(/eagle toastmasters/.test(name)) return {fill:'342B63',accent:'D7C8F0',family:'branded',preset:'branded-classic',style:'Midnight premium',tone:'Formal · club-brand forward · restrained'};
    if(/malang toastmasters/.test(name)) return {fill:'0C4451',accent:'E9C95E',family:'speaker',preset:'speaker-session',style:'Dark teal speaker spotlight',tone:'Speaker-led · confident · modern'};
    if(/bali trainers|coaches/.test(name)) return {fill:'125CA8',accent:'F0D35A',family:'hero',preset:'hero-object',style:'Royal blue concept poster',tone:'Concept-first · bold object metaphor'};
    if(/bali speakers/.test(name)) return {fill:'D95D43',accent:'F3B4B0',family:'editorial',preset:'editorial-airy',style:'Coral editorial',tone:'Airy · topical · youthful'};
    if(/denpasar bahasa/.test(name)) return {fill:'B71C1C',accent:'8C827C',family:'community',preset:'community-watercolor',style:'Red & charcoal identity',tone:'Welcoming · local-language · friendly'};
    if(/magical[- ]?bali/.test(name)) return {fill:'0A5571',accent:'B33B48',family:'editorial',preset:'editorial-split',style:'Light lifestyle editorial',tone:'Clean · conversational · photo-led'};
    if(/makassar/.test(name)) return {fill:'0B5B70',accent:'E8A84A',family:'hero',preset:'hero-story',style:'Teal narrative concept',tone:'Theme-led · story-first · warm'};
    if(/^bali toastmasters club$/.test(name)) return {fill:'173D86',accent:'F3D237',family:'branded',preset:'branded-bold',style:'Blue & yellow campaign',tone:'Bold · energetic · campaign-like'};
    if(/canggu/.test(name)) return {fill:'5B2C1D',accent:'F3A642',family:'hero',preset:'hero-spotlight',style:'Warm cinematic hero',tone:'Dramatic · emotional · story-led'};
    if(/empire/.test(name)) return {fill:'173D66',accent:'D8B45B',family:'branded',preset:'branded-classic',style:'Classic navy club',tone:'Professional · established · clear'};
    if(/kalimantan fiber|adindo/.test(name)) return {fill:'1B4F69',accent:'8FD0B5',family:'structured',preset:'structured-column',style:'Corporate structured',tone:'Practical · clear · businesslike'};
    if(/edupreneurs/.test(name)) return {fill:'7A7A7A',accent:'CFCFCF',family:'editorial',preset:'editorial-headline',style:'Education editorial',tone:'Ideas-first · clean · modern'};
    if(/ubud/.test(name)) return {fill:'3D6954',accent:'D8B56B',family:'community',preset:'community-soft',style:'Earthy community',tone:'Warm · relaxed · people-first'};
    return null;
  }
  function posterClubBrand(club){
    const art=posterArtDirectionForClub(club);
    const brand=club?.publicProfile?.calendarBrand||{};
    const fill=((art?.fill)||brand.fill||'0A4A88').replace(/[^0-9A-Fa-f]/g,'').slice(0,6)||'0A4A88';
    const accent=((art?.accent)||brand.accent||'D4B25F').replace(/[^0-9A-Fa-f]/g,'').slice(0,6)||'D4B25F';
    return {fill:'#'+fill,accent:'#'+accent,art};
  }
  function posterDefaultVenue(club){ const p=club?.publicProfile||{}; return p.locationTitle||p.publicLocation||p.locationAddress||''; }
  function posterDefaultFooter(club){ const p=club?.publicProfile||{}; return p.meetingSchedule||p.posterContactValue||p.instagram||p.officialUrl||''; }
  function posterDefaultContactValue(club){ const p=club?.publicProfile||{}; return p.posterContactValue||p.primaryContact||p.officialUrl||''; }
  function posterDefaultInstagram(club){ const p=club?.publicProfile||{}; return p.instagram||''; }
  function posterDefaultSecondaryBrandLine(club){ const p=club?.publicProfile||{}; return p.publicTagline||p.calendarBrand?.title||''; }
  function posterDefaultLocationNote(club){ const p=club?.publicProfile||{}; return p.publicLocation||p.locationTitle||''; }
  function posterProfileForClub(club){
    if(!club)return {family:'',preset:'',emphasis:'Not selected',density:'Choose a club',note:'Choose a club to see its usual poster DNA.'};
    const art=posterArtDirectionForClub(club);
    if(art) return {family:art.family,preset:art.preset,emphasis:art.style,density:art.tone,note:`${art.style}. ${art.tone}.`};
    return {family:'hero',preset:'hero-spotlight',emphasis:'Theme-first',density:'Balanced density',note:'Flexible general-purpose starting point with strong hierarchy and restrained supporting information.'};
  }
  function posterDefaultsByPurpose(kind){
    if(!kind)return {subtitle:'',cta:'',formatLabel:''};
    switch(kind){
      case 'open-house': return {subtitle:'Open House',cta:'Guests welcome · Register now',formatLabel:'Open House'};
      case 'special': return {subtitle:'Special Event',cta:'Reserve your seat now',formatLabel:'Special Event'};
      case 'membership': return {subtitle:'Membership / Join Us',cta:'Build confidence · join us',formatLabel:'Membership Invite'};
      case 'networking': return {subtitle:'Networking Event',cta:'Join the networking session',formatLabel:'Networking Event'};
      case 'speaker': return {subtitle:'Featured Session',cta:'Register for the featured session',formatLabel:'Speaker / Featured Session'};
      default: return {subtitle:'Regular Meeting',cta:'Guests welcome · RSVP now',formatLabel:'Regular Meeting'};
    }
  }
  function posterPreviewTitleText(state,club){ return state.title||state.theme||club?.name||'Club Poster'; }
  function posterEnsureState(){
    const state=posterState(),clubs=posterSortedClubs();
    if(!clubs.some(c=>String(c.id)===String(state.clubId))) state.clubId='';
    if(!['meeting','open-house','special','membership','networking','speaker'].includes(state.kind)) state.kind='';
    if(!POSTER_TEMPLATE_LIBRARY[state.family]) state.family='';
    if(!state.family || !posterVariantList(state.family).some(v=>v[0]===state.preset)) state.preset='';
    if(!['toastmastersPosterGlobe','toastmastersPosterWordmarkColor','toastmastersPosterWordmarkReverse'].includes(state.logo)) state.logo='';
    if(typeof state.backgroundImage!=='string')state.backgroundImage='';
    if(typeof state.backgroundImageName!=='string')state.backgroundImageName='';
    if(!state.backgroundTint)state.backgroundTint='0.62';
    if(!['4:5','1:1'].includes(state.ratio))state.ratio='4:5';
    return state;
  }
  function posterAutofill(overwriteAll=true){
    const state=posterEnsureState(),club=posterClubById(state.clubId); if(!club){alert('Choose a club first.');return;}
    const defaults=posterDefaultsByPurpose(state.kind),profile=posterProfileForClub(club);
    const next={
      family:profile.family,
      preset:profile.preset,
      subtitle:defaults.subtitle,
      formatLabel:defaults.formatLabel,
      venue:posterDefaultVenue(club),
      cta:defaults.cta,
      footer:posterDefaultFooter(club),
      registerUrl:state.registerUrl||'',
      contactName:'Contact',
      contactValue:posterDefaultContactValue(club),
      instagram:posterDefaultInstagram(club),
      secondaryBrandLine:posterDefaultSecondaryBrandLine(club),
      locationNote:posterDefaultLocationNote(club)
    };
    Object.keys(next).forEach(key=>{ if(overwriteAll || !state[key]) state[key]=next[key]||''; });
    if(typeof persistLocalState==='function') persistLocalState();
    renderPosterGenerator(true);
  }
  function posterSyncFormToState(){
    const state=posterEnsureState();
    POSTER_FIELDS.forEach(([suffix,key])=>{ const el=document.getElementById('clubPoster'+suffix); if(!el)return; state[key]=el.value; });
    if(typeof persistLocalState==='function') persistLocalState();
    return state;
  }
  function svgEsc(s){ return String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function posterTextWidthV461(text,size,weight='700'){
    const key=Number(weight)>=750?'800':Number(weight)>=650?'700':Number(weight)>=550?'600':Number(weight)>=450?'500':'400';
    const glyphs=typeof IG_MONTSERRAT_GLYPHS_V432!=='undefined'?IG_MONTSERRAT_GLYPHS_V432[key]:null;
    return Array.from(String(text)).reduce((sum,ch)=>sum+(glyphs?(glyphs[ch]||glyphs['?']||[600])[0]/1000:.6),0)*size;
  }
  function posterFitTextV461(text,width,height,maxSize,weight='700'){
    const words=String(text||'').trim().split(/\s+/u).filter(Boolean);
    if(!words.length)return {lines:[],size:maxSize,leading:maxSize*1.18};
    for(let size=maxSize;size>=1;size-=.5){
      const lines=[];let line='';
      for(const word of words){
        if(posterTextWidthV461(word,size,weight)>width){
          if(line){lines.push(line);line='';}
          for(const ch of Array.from(word)){if(line&&posterTextWidthV461(line+ch,size,weight)>width){lines.push(line);line='';}line+=ch;}
        }else if(line&&posterTextWidthV461(line+' '+word,size,weight)>width){lines.push(line);line=word;}else line+=(line?' ':'')+word;
      }
      if(line)lines.push(line);
      const leading=size*1.18;
      if(lines.length*leading<=height)return {lines,size,leading};
    }
    return {lines:[String(text)],size:1,leading:1.18};
  }
  function posterWrap(text,maxChars,maxLines){
    const result=[String(text||'')];result.fullText=String(text||'');result.fitChars=maxChars;result.fitLines=maxLines;return result.fullText.trim()?result:[];
  }
  function textBlock(lines,x,y,size,lineHeight,color,weight='700',anchor='start'){
    if(lines.fullText!==undefined){const fit=posterFitTextV461(lines.fullText,lines.fitChars*size*.52,lines.fitLines*lineHeight,size,weight);lines=fit.lines;size=fit.size;lineHeight=fit.leading;}
    return lines.map((line,i)=>`<text x="${x}" y="${y+i*lineHeight}" fill="${color}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" font-family="Montserrat">${svgEsc(line)}</text>`).join('');
  }
  function posterHeadingV461(d,x,top,width,height,maxSize){
    const hasSubtitle=!!String(d.subtitle||'').trim();
    const titleHeight=hasSubtitle?height*.67:height;
    const title=posterFitTextV461(d.title,width,titleHeight,maxSize,'800');
    let html=textBlock(title.lines,x,top+title.size,title.size,title.leading,'currentColor','800');
    if(hasSubtitle){const sub=posterFitTextV461(d.subtitle,width,height-titleHeight-10,26,'450');html+=textBlock(sub.lines,x,top+titleHeight+10+sub.size,sub.size,sub.leading,'currentColor','450');}
    return html;
  }
  function posterFormatDate(iso){ if(!iso) return 'Date TBA'; const d=new Date(iso+'T00:00:00'); return isNaN(d)?iso:d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'}); }
  function posterFormatTime(time){ if(!time) return ''; const parts=String(time).split(':'); if(parts.length<2) return time; const d=new Date(2000,0,1,Number(parts[0])||0,Number(parts[1])||0); return d.toLocaleTimeString('en-GB',{hour:'numeric',minute:'2-digit'}); }
  function posterCoverage(state){
    const mandatory=[state.title,state.date,state.time,state.venue,state.cta,state.kind,state.family];
    const required=mandatory.filter(Boolean).length;
    const optional=[state.wordOfDay,state.definition,state.meetingNumber,state.fee,state.dressCode,state.description,state.speakerName,state.contactValue,state.instagram,state.registerUrl,state.badgeText,state.footer];
    return {required,requiredTotal:mandatory.length,optional:optional.filter(Boolean).length,optionalTotal:optional.length};
  }
  function posterComposeData(){
    const state=posterEnsureState(),club=posterClubById(state.clubId),brand=posterClubBrand(club),ratio=state.ratio==='1:1'?'1:1':'4:5',width=1080,height=ratio==='1:1'?1080:1350;
    const logo=typeof centralBrandAssetUrl==='function'?centralBrandAssetUrl(state.logo):'';
    const defaults=posterDefaultsByPurpose(state.kind);
    const parts=agendaThemePartsV424(state.title||state.theme||'');
    const title=parts.title||'Your Theme Here';
    const subtitle=parts.subtitle||state.subtitle||defaults.subtitle||posterPurposeName(state.kind);
    const dateText=posterFormatDate(state.date),timeText=posterFormatTime(state.time),endText=posterFormatTime(state.endTime);
    const timeRange=timeText?(endText?`${timeText} – ${endText}`:timeText):'Time TBA';
    const venueText=state.venue||posterDefaultVenue(club)||'Venue to be confirmed';
    const clubName=club?.name||'Toastmasters Club';
    const topLabel=state.formatLabel||posterPurposeName(state.kind);
    const coverage=posterCoverage(state);
    const familyMeta=posterFamilyMeta(state.family);
    return {state,club,brand,ratio,width,height,logo,coverage,familyMeta,clubName,topLabel,dateText,timeRange,venueText,title,subtitle,theme:state.theme||title,wordOfDay:state.wordOfDay||'',pronunciation:state.pronunciation||'',definition:state.definition||state.description||'',description:state.description||'',meetingNumber:state.meetingNumber||'',cta:state.cta||defaults.cta,registerUrl:state.registerUrl||'',footer:state.footer||posterDefaultFooter(club)||'',fee:state.fee||'',dressCode:state.dressCode||'',speakerName:state.speakerName||'',speakerRole:state.speakerRole||'',contactName:state.contactName||'',contactValue:state.contactValue||posterDefaultContactValue(club)||'',instagram:state.instagram||posterDefaultInstagram(club)||'',badgeText:state.badgeText||'',secondaryBrandLine:state.secondaryBrandLine||posterDefaultSecondaryBrandLine(club)||'',locationNote:state.locationNote||posterDefaultLocationNote(club)||'',clubCode:(club?.number||club?.publicProfile?.calendarShortName||'').toString(),areaLabel:club?.area?`AREA ${club.area} · DIVISION G · DISTRICT 87`:'DIVISION G · DISTRICT 87',variantLabel:posterVariantName(state.family,state.preset)};
  }

  function posterBackgroundEscV365(v){return String(v||'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');}
  function posterApplyBackgroundV365(svg,d){
    const img=d?.state?.backgroundImage||'';
    if(!img)return svg;
    const tint=Math.max(.30,Math.min(.90,Number(d.state.backgroundTint||.62)));
    const dark=Math.max(.08,Math.min(.28,(1-tint)*.45));
    const image=`<image href="${posterBackgroundEscV365(img)}" x="0" y="0" width="${d.width}" height="${d.height}" preserveAspectRatio="xMidYMid slice"/><rect width="${d.width}" height="${d.height}" fill="#061a31" opacity="${dark.toFixed(2)}"/>`;
    const re=new RegExp(`<rect width="${d.width}" height="${d.height}"([^>]*?)fill="([^"]+)"([^>]*)/>`);
    if(re.test(svg)){
      return svg.replace(re,(full,before,fill,after)=>`${image}<rect width="${d.width}" height="${d.height}"${before}fill="${fill}" opacity="${tint.toFixed(2)}"${after}/>`);
    }
    return svg.replace(/(<svg\b[^>]*>)/,`$1${image}`);
  }
  function posterBackgroundSyncUiV365(){
    const s=posterEnsureState();
    const status=document.getElementById('clubPosterBackgroundStatusV365');
    const thumb=document.getElementById('clubPosterBackgroundThumbV365');
    const range=document.getElementById('clubPosterBackgroundTintV365');
    const value=document.getElementById('clubPosterBackgroundTintValueV365');
    const tint=Math.max(.30,Math.min(.90,Number(s.backgroundTint||.62)));
    if(range)range.value=String(tint);
    if(value)value.textContent=`${Math.round(tint*100)}%`;
    if(status)status.textContent=s.backgroundImage?(s.backgroundImageName||'Custom photo ready'):'No custom photo.';
    if(thumb){
      thumb.innerHTML=s.backgroundImage?`<img src="${posterBackgroundEscV365(s.backgroundImage)}" alt="Custom poster background"><span>${svgEsc(s.backgroundImageName||'Custom photo')}</span>`:'<span>Photo preview</span>';
    }
  }
  window.posterBackgroundImageChangedV365=function(file){
    if(!file)return;
    const reader=new FileReader();
    reader.onload=()=>{
      const image=new Image();
      image.onload=()=>{
        try{
          const max=1800,scale=Math.min(1,max/Math.max(image.width,image.height)),w=Math.max(1,Math.round(image.width*scale)),h=Math.max(1,Math.round(image.height*scale));
          const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
          const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,w,h);
          const s=posterEnsureState();
          s.backgroundImage=canvas.toDataURL('image/jpeg',.86);
          s.backgroundImageName=file.name||'Custom photo';
          if(!s.backgroundTint)s.backgroundTint='0.62';
          if(typeof persistLocalState==='function')persistLocalState();
          posterBackgroundSyncUiV365();
          renderPosterGenerator(true);
        }catch(err){console.warn('Poster background image',err);}
      };
      image.src=String(reader.result||'');
    };
    reader.readAsDataURL(file);
  };
  window.clearPosterBackgroundV365=function(){
    const s=posterEnsureState();s.backgroundImage='';s.backgroundImageName='';
    const input=document.getElementById('clubPosterBackgroundUpload');if(input)input.value='';
    if(typeof persistLocalState==='function')persistLocalState();
    posterBackgroundSyncUiV365();renderPosterGenerator(true);
  };
  window.posterBackgroundTintChangedV365=function(value){
    const s=posterEnsureState();s.backgroundTint=String(Math.max(.30,Math.min(.90,Number(value||.62))));
    if(typeof persistLocalState==='function')persistLocalState();
    posterBackgroundSyncUiV365();renderPosterGenerator(true);
  };

  function posterRenderSvg(override={}){
    const d=posterComposeData();
    d.state={...d.state,...override};
    const renderers={hero:renderHeroSvg,structured:renderStructuredSvg,editorial:renderEditorialSvg,community:renderCommunitySvg,speaker:renderSpeakerSvg,branded:renderBrandedSvg};
    let svg=(renderers[d.state.family]||renderHeroSvg)(d);
    svg=posterApplyBackgroundV365(svg,d);
    const filenameBase=(d.title||d.clubName||'club-poster').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'club-poster';
    return {svg,width:d.width,height:d.height,filename:`${filenameBase}_${d.state.family}_${d.state.date||'draft'}.png`,data:d};
  }
  function baseLogoAndClub(d,fillText='#FFFFFF',subText='#D7E6F6',darkBox=false){
    const boxFill=darkBox?'rgba(255,255,255,0.08)':'rgba(255,255,255,0.68)';
    const boxStroke=darkBox?'rgba(255,255,255,0.12)':'rgba(10,75,136,0.08)';
    return `
      <rect x="68" y="56" width="${d.width-136}" height="110" rx="30" fill="rgba(3,42,96,0.18)" stroke="rgba(255,255,255,0.12)"/>
      <image href="${d.logo}" x="90" y="68" width="${d.state.logo==='toastmastersPosterGlobe'?108:420}" height="92" preserveAspectRatio="xMinYMid meet"/>
      <text x="${d.width-86}" y="104" text-anchor="end" fill="${fillText}" font-size="20" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.clubName.toUpperCase())}</text>
      <text x="${d.width-86}" y="132" text-anchor="end" fill="${subText}" font-size="16" font-weight="700" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.areaLabel)}</text>`;
  }

  function renderHeroSvg(d){
    const isSquare=d.ratio==='1:1';
    const variant=d.state.preset||'hero-spotlight';
    const titleLines=posterWrap(d.title, variant==='hero-object'?16:18, isSquare?3:4);
    const subLines=posterWrap(d.subtitle, 28, 2);
    const descLines=posterWrap(d.definition||d.description||'', 30, isSquare?4:5);
    const venueLines=posterWrap(d.venueText, 24, 3);
    const ctaLines=posterWrap(d.cta, 19, 2);
    let accentArt='';
    if(variant==='hero-story'){
      accentArt=`
      <rect x="${isSquare?610:600}" y="${isSquare?226:240}" width="${isSquare?360:380}" height="${isSquare?520:640}" rx="42" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.16)"/>
      <circle cx="${isSquare?790:790}" cy="${isSquare?430:470}" r="${isSquare?118:140}" fill="rgba(255,255,255,0.16)"/>
      <path d="M ${isSquare?698:690} ${isSquare?520:560} C ${isSquare?746:742} ${isSquare?400:420}, ${isSquare?854:858} ${isSquare?396:420}, ${isSquare?894:902} ${isSquare?520:560}" fill="none" stroke="${d.brand.accent}" stroke-width="14" stroke-linecap="round"/>
      <text x="${isSquare?790:790}" y="${isSquare?688:760}" text-anchor="middle" fill="#FFFFFF" font-size="22" font-weight="800" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.wordOfDay||'Theme first')}</text>
      <text x="${isSquare?790:790}" y="${isSquare?716:792}" text-anchor="middle" fill="#DCE7F5" font-size="18" font-weight="700" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.pronunciation||d.badgeText||'A simple focal story element')}</text>`;
    } else if(variant==='hero-object'){
      accentArt=`
      <circle cx="${isSquare?800:804}" cy="${isSquare?430:498}" r="${isSquare?170:184}" fill="rgba(255,255,255,0.10)"/>
      <circle cx="${isSquare?800:804}" cy="${isSquare?430:498}" r="${isSquare?112:126}" fill="#FFFFFF" fill-opacity="0.96"/>
      <circle cx="${isSquare?800:804}" cy="${isSquare?430:498}" r="${isSquare?66:74}" fill="${d.brand.accent}" fill-opacity="0.88"/>
      <path d="M ${isSquare?800:804} ${isSquare?338:392} L ${isSquare?800:804} ${isSquare?522:604}" stroke="${d.brand.fill}" stroke-width="18" stroke-linecap="round"/>
      <path d="M ${isSquare?720:720} ${isSquare?430:498} L ${isSquare?880:888} ${isSquare?430:498}" stroke="${d.brand.fill}" stroke-width="18" stroke-linecap="round"/>
      <text x="${isSquare?804:808}" y="${isSquare?682:760}" text-anchor="middle" fill="#FFFFFF" font-size="20" font-weight="800" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.badgeText||'Concept-led visual')}</text>`;
    } else {
      accentArt=`
      <circle cx="${isSquare?798:802}" cy="${isSquare?400:430}" r="${isSquare?176:194}" fill="rgba(255,255,255,0.10)"/>
      <circle cx="${isSquare?798:802}" cy="${isSquare?400:430}" r="${isSquare?116:132}" fill="rgba(255,255,255,0.92)"/>
      <path d="M ${isSquare?736:736} ${isSquare?446:482} q 68 -92 132 0" fill="none" stroke="${d.brand.accent}" stroke-width="16" stroke-linecap="round"/>
      <circle cx="${isSquare?798:802}" cy="${isSquare?380:404}" r="${isSquare?36:40}" fill="${d.brand.fill}"/>
      <rect x="${isSquare?640:646}" y="${isSquare?594:640}" width="${isSquare?320:324}" height="${isSquare?84:88}" rx="26" fill="rgba(255,255,255,0.12)"/>
      <text x="${isSquare?800:808}" y="${isSquare?646:696}" text-anchor="middle" fill="#FFFFFF" font-size="20" font-weight="800" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.wordOfDay?`WoD · ${d.wordOfDay}`:(d.badgeText||'Spotlight concept'))}</text>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${d.width}" height="${d.height}" viewBox="0 0 ${d.width} ${d.height}" role="img" aria-label="${svgEsc(d.title)}">
      <defs>
        <linearGradient id="heroBgA" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${d.brand.fill}"/><stop offset="100%" stop-color="#082643"/></linearGradient>
        <linearGradient id="heroGlowA" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${d.brand.accent}" stop-opacity="0.84"/><stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.12"/></linearGradient>
      </defs>
      <rect width="${d.width}" height="${d.height}" fill="url(#heroBgA)"/>
      <circle cx="${d.width-130}" cy="140" r="184" fill="rgba(255,255,255,0.06)"/>
      <circle cx="168" cy="${isSquare?918:1160}" r="170" fill="url(#heroGlowA)" fill-opacity="0.18"/>
      ${baseLogoAndClub(d)}
      <text x="84" y="${isSquare?238:254}" fill="rgba(255,255,255,0.84)" font-size="20" font-weight="800" letter-spacing="3" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.topLabel.toUpperCase())}</text>
      <g style="color:#FFFFFF">${posterHeadingV461(d,84,isSquare?278:294,470,isSquare?258:356,isSquare?74:80)}</g>
      
      <rect x="84" y="${isSquare?620:760}" width="${isSquare?446:466}" height="${isSquare?278:328}" rx="32" fill="rgba(255,255,255,0.10)" stroke="rgba(255,255,255,0.14)"/>
      <text x="116" y="${isSquare?672:818}" fill="#F4E4AF" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">DATE · TIME</text>
      <text x="116" y="${isSquare?714:862}" fill="#FFFFFF" font-size="30" font-weight="800" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.dateText)}</text>
      <text x="116" y="${isSquare?752:902}" fill="#D9E7F6" font-size="24" font-weight="700" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.timeRange)}</text>
      <text x="116" y="${isSquare?804:958}" fill="#F4E4AF" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">VENUE</text>
      ${textBlock(venueLines,116,isSquare?840:994,22,28,'#FFFFFF','700')}
      ${descLines.length?textBlock(descLines,84,isSquare?566:690,22,28,'#D9E7F6','450'):''}
      ${accentArt}
      <rect x="${isSquare?604:598}" y="${isSquare?808:1060}" width="${isSquare?392:396}" height="${isSquare?110:122}" rx="28" fill="rgba(255,255,255,0.95)"/>
      ${textBlock(ctaLines,isSquare?640:634,isSquare?854:1107,24,29,d.brand.fill,'760')}
      <text x="${isSquare?640:634}" y="${isSquare?904:1156}" fill="#506B88" font-size="18" font-weight="700" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.registerUrl||'')}</text>
    </svg>`;
  }

  function renderStructuredSvg(d){
    const isSquare=d.ratio==='1:1';
    const variant=d.state.preset||'structured-grid';
    const titleLines=posterWrap(d.title,18,3);
    const descLines=posterWrap(d.description||d.definition||d.subtitle||'', 38, isSquare?4:5);
    const venueLines=posterWrap(d.venueText,24,3);
    const ctaLines=posterWrap(d.cta,17,2);
    const contactLines=posterWrap(d.contactValue||d.instagram||d.footer||'', 28, 3);
    let body='';
    if(variant==='structured-column'){
      body=`
      <rect x="86" y="336" width="280" height="${isSquare?508:744}" rx="28" fill="#F7F2E7"/>
      <text x="118" y="390" fill="#173B67" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">WHEN</text>
      <text x="118" y="436" fill="#173B67" font-size="34" font-weight="800" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.dateText)}</text>
      <text x="118" y="476" fill="#516C89" font-size="24" font-weight="700" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.timeRange)}</text>
      <text x="118" y="542" fill="#173B67" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">WHERE</text>
      ${textBlock(venueLines,118,584,22,28,'#35506F','700')}
      ${d.fee?`<text x="118" y="714" fill="#173B67" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">NOTE</text><text x="118" y="756" fill="#516C89" font-size="22" font-weight="700" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.fee)}</text>`:''}
      ${d.wordOfDay?`<text x="118" y="${isSquare?878:956}" fill="#173B67" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">WoD</text><text x="118" y="${isSquare?916:994}" fill="#173B67" font-size="26" font-weight="800" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.wordOfDay)}</text><text x="118" y="${isSquare?948:1028}" fill="#6A829E" font-size="18" font-weight="700" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.pronunciation||'')}</text>`:''}
      <rect x="400" y="336" width="594" height="${isSquare?508:744}" rx="28" fill="${d.brand.fill}"/>
      <text x="432" y="390" fill="#F4E4AF" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">ABOUT THE MEETING</text>
      ${textBlock(descLines,432,440,24,30,'#FFFFFF','450')}
      <rect x="432" y="${isSquare?748:968}" width="530" height="92" rx="24" fill="rgba(255,255,255,0.10)"/>
      ${textBlock(ctaLines,460,isSquare?784:1006,23,27,'#FFFFFF','760')}
      <text x="460" y="${isSquare?836:1056}" fill="#D5E6F7" font-size="18" font-weight="700" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.registerUrl||'')}</text>
      ${contactLines.length?textBlock(contactLines,432,isSquare?908:1140,18,24,'#D5E6F7','700'):''}`;
    } else if(variant==='structured-campaign'){
      body=`
      <rect x="86" y="346" width="908" height="120" rx="26" fill="${d.brand.fill}"/>
      <text x="540" y="395" text-anchor="middle" fill="#F4E4AF" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">MEETING AT A GLANCE</text>
      <text x="540" y="438" text-anchor="middle" fill="#FFFFFF" font-size="30" font-weight="800" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.dateText)} · ${svgEsc(d.timeRange)} · ${svgEsc(d.venueText)}</text>
      <rect x="86" y="500" width="430" height="${isSquare?470:610}" rx="28" fill="#FFFFFF"/>
      <text x="118" y="552" fill="#173B67" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">WHY JOIN US</text>
      ${textBlock(descLines,118,598,22,28,'#35506F','450')}
      <rect x="118" y="${isSquare?826:1002}" width="364" height="108" rx="24" fill="#F7F2E7"/>
      ${textBlock(ctaLines,146,isSquare?867:1045,23,27,d.brand.fill,'760')}
      <text x="146" y="${isSquare?920:1098}" fill="#516C89" font-size="18" font-weight="700" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.registerUrl||'')}</text>
      <rect x="548" y="500" width="446" height="${isSquare?470:610}" rx="28" fill="#F7F2E7"/>
      <text x="580" y="552" fill="#173B67" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">GOOD TO KNOW</text>
      <text x="580" y="604" fill="#173B67" font-size="22" font-weight="800" font-family="Montserrat, Arial, sans-serif">Format · ${svgEsc(d.topLabel)}</text>
      ${d.wordOfDay?`<text x="580" y="650" fill="#516C89" font-size="22" font-weight="700" font-family="Montserrat, Arial, sans-serif">WoD · ${svgEsc(d.wordOfDay)}</text>`:''}
      ${d.speakerName?`<text x="580" y="694" fill="#516C89" font-size="22" font-weight="700" font-family="Montserrat, Arial, sans-serif">Speaker · ${svgEsc(d.speakerName)}</text>`:''}
      ${d.fee?`<text x="580" y="738" fill="#516C89" font-size="22" font-weight="700" font-family="Montserrat, Arial, sans-serif">Fee · ${svgEsc(d.fee)}</text>`:''}
      ${d.dressCode?`<text x="580" y="782" fill="#516C89" font-size="22" font-weight="700" font-family="Montserrat, Arial, sans-serif">Dress code · ${svgEsc(d.dressCode)}</text>`:''}
      ${contactLines.length?textBlock(contactLines,580,846,20,26,'#173B67','700'):''}`;
    } else {
      body=`
      <rect x="86" y="348" width="430" height="230" rx="28" fill="#FFFFFF"/>
      <text x="118" y="400" fill="#173B67" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">DATE · TIME</text>
      <text x="118" y="446" fill="#173B67" font-size="34" font-weight="800" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.dateText)}</text>
      <text x="118" y="486" fill="#516C89" font-size="24" font-weight="700" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.timeRange)}</text>
      <text x="118" y="530" fill="#173B67" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">VENUE</text>
      ${textBlock(venueLines,118,566,22,28,'#35506F','700')}
      <rect x="548" y="348" width="446" height="230" rx="28" fill="${d.brand.fill}"/>
      <text x="580" y="400" fill="#F4E4AF" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">ABOUT THE MEETING</text>
      ${textBlock(descLines,580,448,22,28,'#FFFFFF','450')}
      <rect x="86" y="614" width="430" height="${isSquare?254:294}" rx="28" fill="#F7F2E7"/>
      <text x="118" y="668" fill="#173B67" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">REGISTRATION</text>
      ${textBlock(ctaLines,118,711,23,27,d.brand.fill,'760')}
      <text x="118" y="754" fill="#516C89" font-size="18" font-weight="700" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.registerUrl||'')}</text>
      ${contactLines.length?textBlock(contactLines,118,808,18,24,'#173B67','700'):''}
      <rect x="548" y="614" width="446" height="${isSquare?254:294}" rx="28" fill="#F7F2E7"/>
      <text x="580" y="668" fill="#173B67" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">MEETING DETAILS</text>
      <text x="580" y="716" fill="#173B67" font-size="22" font-weight="800" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.meetingNumber||'')}</text>
      ${d.wordOfDay?`<text x="580" y="756" fill="#516C89" font-size="22" font-weight="700" font-family="Montserrat, Arial, sans-serif">WoD · ${svgEsc(d.wordOfDay)}</text>`:''}
      ${d.fee?`<text x="580" y="796" fill="#516C89" font-size="22" font-weight="700" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.fee)}</text>`:''}
      ${d.dressCode?`<text x="580" y="836" fill="#516C89" font-size="20" font-weight="700" font-family="Montserrat, Arial, sans-serif">Dress code · ${svgEsc(d.dressCode)}</text>`:''}`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${d.width}" height="${d.height}" viewBox="0 0 ${d.width} ${d.height}" role="img" aria-label="${svgEsc(d.title)}">
      <rect width="${d.width}" height="${d.height}" fill="#0B2F57"/>
      <rect x="0" y="0" width="${d.width}" height="152" fill="${d.brand.fill}"/>
      <rect x="68" y="186" width="${d.width-136}" height="${d.height-254}" rx="34" fill="#F6F3EB"/>
      <image href="${d.logo}" x="78" y="32" width="310" height="84" preserveAspectRatio="xMinYMid meet"/>
      <text x="${d.width-84}" y="72" text-anchor="end" fill="#FFFFFF" font-size="20" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.clubName.toUpperCase())}</text>
      <text x="${d.width-84}" y="100" text-anchor="end" fill="#D5E6F7" font-size="16" font-weight="700" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.secondaryBrandLine||d.areaLabel)}</text>
      <text x="94" y="246" fill="#17406F" font-size="20" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.topLabel.toUpperCase())}</text>
      <g style="color:${d.brand.fill}">${posterHeadingV461(d,94,268,892,96,60)}</g>
      ${d.badgeText?`<rect x="758" y="226" width="228" height="46" rx="16" fill="${d.brand.accent}"/><text x="872" y="256" text-anchor="middle" fill="#17375A" font-size="18" font-weight="900" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.badgeText.toUpperCase())}</text>`:''}
      ${body}
      <rect x="68" y="${d.height-86}" width="${d.width-136}" height="34" rx="14" fill="rgba(255,255,255,0.10)"/>
      <text x="88" y="${d.height-63}" fill="#D5E6F7" font-size="16" font-weight="700" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.instagram||d.footer||d.clubCode)}</text>
    </svg>`;
  }

  function renderEditorialSvg(d){
    const isSquare=d.ratio==='1:1';
    const variant=d.state.preset||'editorial-airy';
    const titleLines=posterWrap(d.title, variant==='editorial-headline'?14:18, variant==='editorial-headline'?5:4);
    const subLines=posterWrap(d.subtitle, 24, 2);
    const descLines=posterWrap(d.description||d.definition||'', 30, 5);
    const venueLines=posterWrap(d.venueText, 20, 3);
    let body='';
    if(variant==='editorial-split'){
      body=`
      <line x1="560" y1="180" x2="560" y2="${d.height-120}" stroke="rgba(23,64,111,0.14)" stroke-width="2"/>
      <g style="color:#143B68">${posterHeadingV461(d,76,238,600,350,60)}</g>
      
      ${descLines.length?textBlock(descLines,76,620,22,28,'#224B76','450'):''}
      <text x="604" y="262" fill="#17406F" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">DATE · TIME</text>
      <text x="604" y="306" fill="#17406F" font-size="30" font-weight="800" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.dateText)}</text>
      <text x="604" y="344" fill="#516C89" font-size="24" font-weight="700" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.timeRange)}</text>
      <text x="604" y="414" fill="#17406F" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">VENUE</text>
      ${textBlock(venueLines,604,454,22,28,'#224B76','700')}
      ${d.wordOfDay?`<text x="604" y="584" fill="#17406F" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">WoD</text><text x="604" y="626" fill="#17406F" font-size="28" font-weight="800" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.wordOfDay)}</text>`:''}
      <rect x="604" y="${d.height-224}" width="330" height="108" rx="24" fill="${d.brand.fill}"/>
      ${textBlock(posterWrap(d.cta,20,2),632,d.height-188,22,27,'#FFFFFF','760')}
      ${d.registerUrl?`<text x="632" y="${d.height-84}" fill="#17406F" font-size="16" font-weight="500" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.registerUrl)}</text>`:''}`;
    } else if(variant==='editorial-headline'){
      body=`
      <g style="color:#143B68">${posterHeadingV461(d,76,238,600,350,60)}</g>
      
      <rect x="76" y="${isSquare?704:846}" width="930" height="170" rx="34" fill="#FFFFFF" stroke="rgba(16,62,112,0.10)"/>
      <text x="108" y="${isSquare?756:902}" fill="#17406F" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">EVENT DETAILS</text>
      <text x="108" y="${isSquare?798:948}" fill="#17406F" font-size="28" font-weight="800" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.dateText)} · ${svgEsc(d.timeRange)}</text>
      <text x="108" y="${isSquare?836:990}" fill="#516C89" font-size="22" font-weight="700" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.venueText)}</text>
      ${d.wordOfDay?`<text x="698" y="${isSquare?798:948}" fill="#17406F" font-size="24" font-weight="800" font-family="Montserrat, Arial, sans-serif">WoD · ${svgEsc(d.wordOfDay)}</text>`:''}
      <rect x="76" y="${d.height-164}" width="360" height="88" rx="22" fill="${d.brand.fill}"/>
      ${textBlock(posterWrap(d.cta,18,2),106,d.height-132,22,26,'#FFFFFF','760')}
      ${descLines.length?textBlock(descLines,560,isSquare?556:650,22,28,'#224B76','450'):''}`;
    } else {
      body=`
      <g style="color:#143B68">${posterHeadingV461(d,76,238,600,350,60)}</g>
      
      ${d.wordOfDay?`<rect x="76" y="${isSquare?566:662}" width="252" height="50" rx="16" fill="${d.brand.accent}" fill-opacity="0.42"/><text x="96" y="${isSquare?599:695}" fill="#17406F" font-size="20" font-weight="800" font-family="Montserrat, Arial, sans-serif">WoD · ${svgEsc(d.wordOfDay)}</text>`:''}
      ${descLines.length?textBlock(descLines,76,isSquare?676:784,22,28,'#224B76','450'):''}
      <rect x="${d.width-382}" y="236" width="296" height="${isSquare?540:694}" rx="34" fill="#FFFFFF" stroke="rgba(16,62,112,0.10)"/>
      <text x="${d.width-352}" y="292" fill="#17406F" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">WHEN</text>
      <text x="${d.width-352}" y="336" fill="#17406F" font-size="28" font-weight="800" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.dateText)}</text>
      <text x="${d.width-352}" y="372" fill="#516C89" font-size="22" font-weight="700" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.timeRange)}</text>
      <text x="${d.width-352}" y="440" fill="#17406F" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">WHERE</text>
      ${textBlock(venueLines,d.width-352,478,20,26,'#224B76','700')}
      <rect x="${d.width-352}" y="${isSquare?742:930}" width="236" height="98" rx="24" fill="${d.brand.fill}"/>
      ${textBlock(posterWrap(d.cta,15,2),d.width-326,isSquare?776:965,20,25,'#FFFFFF','760')}
      ${d.registerUrl?`<text x="${d.width-326}" y="${isSquare?862:1054}" fill="#17406F" font-size="15" font-weight="500" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.registerUrl)}</text>`:''}`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${d.width}" height="${d.height}" viewBox="0 0 ${d.width} ${d.height}" role="img" aria-label="${svgEsc(d.title)}">
      <rect width="${d.width}" height="${d.height}" fill="#F7F4EC"/>
      <rect x="${d.width-420}" y="0" width="420" height="${d.height}" fill="${d.brand.fill}" fill-opacity="0.08"/>
      <circle cx="${d.width-130}" cy="210" r="140" fill="${d.brand.accent}" fill-opacity="0.18"/>
      <image href="${d.logo}" x="62" y="56" width="320" height="86" preserveAspectRatio="xMinYMid meet"/>
      <text x="340" y="100" fill="#17406F" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.clubName.toUpperCase())}</text>
      <text x="340" y="126" fill="#6C839F" font-size="15" font-weight="700" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.secondaryBrandLine||d.areaLabel)}</text>
      <text x="76" y="198" fill="#17406F" font-size="20" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.topLabel.toUpperCase())}</text>
      ${body}
    </svg>`;
  }

  function renderCommunitySvg(d){
    const isSquare=d.ratio==='1:1';
    const variant=d.state.preset||'community-soft';
    const titleLines=posterWrap(d.title,18,4);
    const subLines=posterWrap(d.subtitle,26,2);
    const venueLines=posterWrap(d.venueText,24,3);
    const descLines=posterWrap(d.description||d.definition||'', 30, 4);
    let decor='';
    if(variant==='community-watercolor'){
      decor=`<circle cx="166" cy="196" r="120" fill="${d.brand.fill}" fill-opacity="0.10"/><circle cx="918" cy="304" r="150" fill="${d.brand.accent}" fill-opacity="0.18"/><circle cx="852" cy="946" r="132" fill="${d.brand.fill}" fill-opacity="0.10"/>`;
    }else if(variant==='community-lifestyle'){
      decor=`<rect x="618" y="252" width="320" height="340" rx="42" fill="${d.brand.fill}" fill-opacity="0.12"/><rect x="654" y="288" width="248" height="268" rx="34" fill="#FFFFFF"/><circle cx="778" cy="394" r="72" fill="${d.brand.accent}" fill-opacity="0.50"/><path d="M726 474 q 54 -44 104 0" fill="none" stroke="${d.brand.fill}" stroke-width="12" stroke-linecap="round"/>`;
    }else{
      decor=`<circle cx="140" cy="200" r="92" fill="${d.brand.fill}" fill-opacity="0.10"/><circle cx="920" cy="280" r="120" fill="${d.brand.accent}" fill-opacity="0.16"/><circle cx="776" cy="402" r="72" fill="#FFFFFF"/><path d="M730 438 C 750 468, 810 474, 844 444" fill="none" stroke="${d.brand.fill}" stroke-width="12" stroke-linecap="round"/>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${d.width}" height="${d.height}" viewBox="0 0 ${d.width} ${d.height}" role="img" aria-label="${svgEsc(d.title)}">
      <rect width="${d.width}" height="${d.height}" fill="#F8F5EF"/>
      <path d="M0 1120 C 180 1000, 300 980, 520 1080 C 740 1180, 890 1180, 1080 1020 L1080 1350 L0 1350Z" fill="${d.brand.accent}" fill-opacity="0.28"/>
      ${decor}
      <image href="${d.logo}" x="62" y="58" width="310" height="82" preserveAspectRatio="xMinYMid meet"/>
      <text x="328" y="100" fill="#17406F" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.clubName.toUpperCase())}</text>
      <text x="328" y="126" fill="#7A8EA8" font-size="15" font-weight="700" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.secondaryBrandLine||'Warm community invite')}</text>
      <rect x="70" y="184" width="940" height="1002" rx="42" fill="#FFFFFF" stroke="rgba(15,59,112,0.10)"/>
      <text x="116" y="252" fill="#17406F" font-size="20" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.topLabel.toUpperCase())}</text>
      <g style="color:#153D69">${posterHeadingV461(d,116,282,848,isSquare?278:316,58)}</g>
      
      ${variant==='community-lifestyle' ? '' : `<rect x="618" y="252" width="316" height="316" rx="40" fill="${d.brand.fill}" fill-opacity="0.10"/>`}
      <rect x="116" y="${isSquare?560:594}" width="820" height="158" rx="28" fill="${d.brand.fill}"/>
      <text x="148" y="${isSquare?608:646}" fill="#F4E4AF" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">WHEN · WHERE</text>
      <text x="148" y="${isSquare?650:690}" fill="#FFFFFF" font-size="30" font-weight="800" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.dateText)} · ${svgEsc(d.timeRange)}</text>
      ${textBlock(venueLines,148,isSquare?688:728,22,28,'#DCE7F5','700')}
      ${d.wordOfDay?`<rect x="116" y="${isSquare?760:834}" width="270" height="54" rx="18" fill="${d.brand.accent}" fill-opacity="0.28"/><text x="136" y="${isSquare?796:870}" fill="#17406F" font-size="22" font-weight="800" font-family="Montserrat, Arial, sans-serif">WoD · ${svgEsc(d.wordOfDay)}</text>`:''}
      ${descLines.length?textBlock(descLines,116,isSquare?878:972,23,30,'#224B76','450'):''}
      <rect x="116" y="${d.height-146}" width="360" height="92" rx="24" fill="${d.brand.accent}"/>
      ${textBlock(posterWrap(d.cta,18,2),146,d.height-112,22,26,'#17375A','760')}
      <text x="520" y="${d.height-98}" fill="#173B67" font-size="20" font-weight="800" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.contactValue||d.instagram||d.footer)}</text>
    </svg>`;
  }

  function renderSpeakerSvg(d){
    const isSquare=d.ratio==='1:1';
    const variant=d.state.preset||'speaker-portrait';
    const titleLines=posterWrap(d.title,18,3);
    const venueLines=posterWrap(d.venueText,24,3);
    const descLines=posterWrap(d.description||d.definition||d.subtitle||'', 30, 5);
    const ctaText=d.registerUrl||d.instagram||d.contactValue||'';
    let rightBody='';
    if(variant==='speaker-duo'){
      rightBody=`
      <rect x="580" y="236" width="430" height="360" rx="40" fill="rgba(255,255,255,0.08)"/>
      <circle cx="700" cy="390" r="74" fill="rgba(255,255,255,0.16)"/><circle cx="890" cy="390" r="74" fill="rgba(255,255,255,0.16)"/>
      <circle cx="700" cy="372" r="44" fill="#FFFFFF"/><circle cx="890" cy="372" r="44" fill="#FFFFFF"/>
      <text x="700" y="486" text-anchor="middle" fill="#FFFFFF" font-size="24" font-weight="800" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.speakerName||'')}</text>
      <text x="890" y="486" text-anchor="middle" fill="#FFFFFF" font-size="24" font-weight="800" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.speakerRole||'')}</text>
      <text x="796" y="548" text-anchor="middle" fill="#D5E6F7" font-size="18" font-weight="700" font-family="Montserrat, Arial, sans-serif">Dual guest or host spotlight</text>`;
    } else if(variant==='speaker-session'){
      rightBody=`
      <rect x="580" y="236" width="430" height="240" rx="40" fill="rgba(255,255,255,0.08)"/>
      <text x="614" y="292" fill="#F4E4AF" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">FEATURED SESSION</text>
      ${textBlock(posterWrap(d.subtitle||'Learning outcomes or featured topic',24,3),614,344,26,32,'#FFFFFF','800')}
      ${descLines.length?textBlock(descLines,614,470,20,26,'#D5E6F7','450'):''}
      <rect x="580" y="514" width="430" height="${isSquare?340:420}" rx="32" fill="#FFFFFF"/>
      <text x="612" y="566" fill="#173B67" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">FEATURED SPEAKER</text>
      <text x="612" y="626" fill="#173B67" font-size="40" font-weight="800" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.speakerName||'')}</text>
      <text x="612" y="668" fill="#5A728F" font-size="24" font-weight="700" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.speakerRole||'')}</text>`;
    } else {
      rightBody=`
      <rect x="580" y="236" width="430" height="460" rx="42" fill="rgba(255,255,255,0.08)"/>
      <circle cx="795" cy="438" r="128" fill="rgba(255,255,255,0.18)"/>
      <circle cx="795" cy="418" r="82" fill="#FFFFFF"/>
      <path d="M744 526 q50 -54 102 0" fill="none" stroke="${d.brand.accent}" stroke-width="16" stroke-linecap="round"/>
      <circle cx="795" cy="380" r="34" fill="${d.brand.fill}"/>
      <text x="795" y="628" text-anchor="middle" fill="#FFFFFF" font-size="24" font-weight="800" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.speakerName||'')}</text>
      <text x="795" y="660" text-anchor="middle" fill="#D5E6F7" font-size="18" font-weight="700" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.speakerRole||'')}</text>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${d.width}" height="${d.height}" viewBox="0 0 ${d.width} ${d.height}" role="img" aria-label="${svgEsc(d.title)}">
      <defs><linearGradient id="speakerBgA" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#092742"/><stop offset="100%" stop-color="${d.brand.fill}"/></linearGradient></defs>
      <rect width="${d.width}" height="${d.height}" fill="url(#speakerBgA)"/>
      ${baseLogoAndClub(d)}
      <rect x="70" y="212" width="470" height="1060" rx="36" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.12)"/>
      <text x="110" y="274" fill="#F4E4AF" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.topLabel.toUpperCase())}</text>
      <g style="color:#FFFFFF">${posterHeadingV461(d,110,300,460,202,60)}</g>
      ${d.wordOfDay?`<text x="110" y="540" fill="#D6E6F7" font-size="22" font-weight="700" font-family="Montserrat, Arial, sans-serif">WoD · ${svgEsc(d.wordOfDay)}</text>`:''}
      <text x="110" y="604" fill="#F4E4AF" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">DATE · TIME</text>
      <text x="110" y="648" fill="#FFFFFF" font-size="30" font-weight="800" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.dateText)}</text>
      <text x="110" y="686" fill="#D6E6F7" font-size="24" font-weight="700" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.timeRange)}</text>
      <text x="110" y="748" fill="#F4E4AF" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">VENUE</text>
      ${textBlock(venueLines,110,790,22,28,'#FFFFFF','700')}
      ${descLines.length?textBlock(descLines,110,920,22,28,'#D6E6F7','450'):''}
      ${rightBody}
      <rect x="580" y="${isSquare?880:986}" width="430" height="${isSquare?180:218}" rx="28" fill="${d.brand.accent}"/>
      ${textBlock(posterWrap(d.cta,23,2),612,isSquare?938:1050,22,27,'#17375A','760')}
      ${d.registerUrl?`<text x="612" y="${isSquare?1036:1150}" fill="#17375A" font-size="16" font-weight="500" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.registerUrl)}</text>`:''}
    </svg>`;
  }

  function renderBrandedSvg(d){
    const isSquare=d.ratio==='1:1';
    const variant=d.state.preset||'branded-bold';
    const titleLines=posterWrap(d.title,16,4);
    const descLines=posterWrap(d.description||d.definition||'', 30, 4);
    const venueLines=posterWrap(d.venueText,24,3);
    let body='';
    if(variant==='branded-ribbon'){
      body=`
      <rect x="88" y="232" width="360" height="44" rx="16" fill="${d.brand.accent}"/><text x="268" y="260" text-anchor="middle" fill="#17375A" font-size="18" font-weight="900" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.topLabel.toUpperCase())}</text>
      <g style="color:#FFFFFF">${posterHeadingV461(d,100,310,880,isSquare?210:270,68)}</g>
      <rect x="88" y="${isSquare?610:748}" width="904" height="136" rx="30" fill="rgba(255,255,255,0.10)"/>
      <text x="124" y="${isSquare?664:804}" fill="#FFFFFF" font-size="28" font-weight="800" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.dateText)} · ${svgEsc(d.timeRange)}</text>
      <text x="124" y="${isSquare?704:846}" fill="#DCE7F5" font-size="22" font-weight="700" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.venueText)}</text>
      ${descLines.length?textBlock(descLines,88,isSquare?830:980,22,28,'#D9E7F6','450'):''}`;
    } else if(variant==='branded-classic'){
      body=`
      <rect x="88" y="232" width="904" height="${isSquare?720:900}" rx="34" fill="rgba(255,255,255,0.10)" stroke="rgba(255,255,255,0.16)"/>
      <text x="124" y="296" fill="#F4E4AF" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.topLabel.toUpperCase())}</text>
      <g style="color:#FFFFFF">${posterHeadingV461(d,100,310,880,isSquare?210:270,68)}</g>
      ${d.wordOfDay?`<text x="124" y="${isSquare?548:626}" fill="#DCE7F5" font-size="24" font-weight="700" font-family="Montserrat, Arial, sans-serif">Word of the Day · ${svgEsc(d.wordOfDay)}</text>`:''}
      <rect x="124" y="${isSquare?624:716}" width="360" height="176" rx="28" fill="#FFFFFF"/>
      <text x="154" y="${isSquare?674:766}" fill="#173B67" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">WHEN</text>
      <text x="154" y="${isSquare?716:808}" fill="#173B67" font-size="30" font-weight="800" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.dateText)}</text>
      <text x="154" y="${isSquare?752:846}" fill="#516C89" font-size="24" font-weight="700" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.timeRange)}</text>
      <rect x="520" y="${isSquare?624:716}" width="420" height="176" rx="28" fill="#082542"/>
      <text x="550" y="${isSquare?674:766}" fill="#F4E4AF" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">WHERE / CTA</text>
      ${textBlock(posterWrap(d.venueText,31,1),550,isSquare?714:808,19,22,'#FFFFFF','650')}
      ${textBlock(posterWrap(d.cta,25,2),550,isSquare?751:845,19,23,'#D5E6F7','700')}`;
    } else {
      body=`
      <text x="100" y="286" fill="#F4E4AF" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.topLabel.toUpperCase())}</text>
      <g style="color:#FFFFFF">${posterHeadingV461(d,100,310,880,isSquare?210:270,68)}</g>
      ${d.wordOfDay?`<text x="100" y="${isSquare?566:610}" fill="#DCE7F5" font-size="24" font-weight="700" font-family="Montserrat, Arial, sans-serif">Word of the Day · ${svgEsc(d.wordOfDay)}</text>`:''}
      <rect x="100" y="${d.height-296}" width="360" height="176" rx="28" fill="#FFFFFF"/>
      <text x="130" y="${d.height-246}" fill="#173B67" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">WHEN</text>
      <text x="130" y="${d.height-204}" fill="#173B67" font-size="32" font-weight="800" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.dateText)}</text>
      <text x="130" y="${d.height-164}" fill="#516C89" font-size="26" font-weight="700" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.timeRange)}</text>
      <rect x="490" y="${d.height-296}" width="520" height="176" rx="28" fill="#082542"/>
      <text x="522" y="${d.height-246}" fill="#F4E4AF" font-size="18" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">WHERE / CTA</text>
      ${textBlock(posterWrap(d.venueText,24,2),522,d.height-206,20,27,'#FFFFFF','650')}
      ${textBlock(posterWrap(d.cta,31,1),522,d.height-145,19,22,'#D5E6F7','700')}
      ${descLines.length?textBlock(descLines,580,632,22,28,'#D9E7F6','450'):''}`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${d.width}" height="${d.height}" viewBox="0 0 ${d.width} ${d.height}" role="img" aria-label="${svgEsc(d.title)}">
      <rect width="${d.width}" height="${d.height}" fill="${d.brand.fill}"/>
      <rect x="0" y="0" width="${d.width}" height="164" fill="#082542"/>
      <image href="${d.logo}" x="62" y="38" width="320" height="86" preserveAspectRatio="xMinYMid meet"/>
      <text x="340" y="84" fill="#FFFFFF" font-size="20" font-weight="800" letter-spacing="2" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.clubName.toUpperCase())}</text>
      <text x="340" y="114" fill="#D5E6F7" font-size="16" font-weight="700" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.secondaryBrandLine||d.areaLabel)}</text>
      <rect x="70" y="220" width="940" height="744" rx="34" fill="rgba(255,255,255,0.10)" stroke="rgba(255,255,255,0.12)"/>
      ${body}
      <text x="100" y="${d.height-54}" fill="#DCE7F5" font-size="18" font-weight="700" font-family="Montserrat, Arial, sans-serif">${svgEsc(d.contactValue||d.instagram||d.footer)}</text>
    </svg>`;
  }
  function posterDesignChoicesV460(){
    const preview=document.getElementById('clubPosterPreview'),state=posterEnsureState();
    if(!preview)return;
    let gallery=document.getElementById('posterDesignChoicesV460');
    if(!gallery){gallery=document.createElement('section');gallery.id='posterDesignChoicesV460';gallery.setAttribute('aria-label','Live poster designs');preview.parentNode.insertBefore(gallery,preview);}
    gallery.hidden=!state.clubId;
    if(!state.clubId){gallery.innerHTML='';return;}
    gallery.innerHTML='<div class="poster-design-heading-v460"><strong>Choose a design</strong><span>Same meeting · live previews</span></div><div class="poster-design-grid-v460">'+POSTER_FAMILY_ORDER.map(family=>{
      const preset=family===state.family?state.preset:posterVariantList(family)[0]?.[0];
      const active=family===state.family;
      return `<button type="button" class="poster-design-card-v460${active?' is-active':''}" aria-pressed="${active}" onclick="posterChooseDesignV460('${family}','${preset}')"><span class="poster-design-art-v460">${posterRenderSvg({family,preset}).svg}</span><strong>${svgEsc(POSTER_TEMPLATE_LIBRARY[family].label)}</strong></button>`;
    }).join('')+'</div><div class="poster-near-actions-v460"><span>PNG · Montserrat · '+(state.ratio==='1:1'?'1080 × 1080':'1080 × 1350')+'</span><button type="button" onclick="exportClubPosterPng()">Download PNG</button></div>';
    // Repeated SVG gradient IDs must be unique across the six previews.
    gallery.querySelectorAll('.poster-design-art-v460').forEach((card,index)=>{const prefix='poster460-'+index+'-';card.querySelectorAll('[id]').forEach(el=>{const old=el.id;el.id=prefix+old;card.querySelectorAll('*').forEach(node=>{for(const attr of ['fill','stroke','clip-path','mask','filter']){const value=node.getAttribute(attr);if(value?.includes('url(#'+old+')'))node.setAttribute(attr,value.replaceAll('url(#'+old+')','url(#'+prefix+old+')'));}});});});
    const note=document.getElementById('posterThemeReadV460');if(note){const parts=agendaThemePartsV424(state.title);note.textContent=parts.hasSubtitle||state.subtitle?'✓ Theme + supporting line ready':'Add an optional subtitle, or separate it from the headline with a colon.';}
  }
  window.posterChooseDesignV460=function(family,preset){const state=posterEnsureState();state.family=family;state.preset=preset;if(typeof persistLocalState==='function')persistLocalState();renderPosterGenerator(true);};
  function posterPopulateSelect(selectId,items,currentValue,placeholder){
    const el=document.getElementById(selectId); if(!el)return;
    el.innerHTML=`<option value="">${svgEsc(placeholder||'Choose…')}</option>`+items.map(([value,label,subtitle])=>`<option value="${svgEsc(value)}"${subtitle?` data-subtitle="${svgEsc(subtitle)}"`:''}>${svgEsc(label)}</option>`).join('');
    el.value=items.some(([value])=>String(value)===String(currentValue))?currentValue:'';
  }
  function posterRefreshTemplateSelectors(){
    const state=posterEnsureState();
    posterPopulateSelect('clubPosterFamily',POSTER_FAMILY_ORDER.map(id=>[id,POSTER_TEMPLATE_LIBRARY[id].label,POSTER_TEMPLATE_LIBRARY[id].description]),state.family,'Choose family…');
    const variants=posterVariantList(state.family).map(v=>[v[0],v[1],state.family?`${POSTER_TEMPLATE_LIBRARY[state.family].label} template`:'' ]);
    posterPopulateSelect('clubPosterPreset',variants,state.preset,state.family?'Choose variant…':'Choose family first…');
    const preset=document.getElementById('clubPosterPreset');if(preset)preset.disabled=!state.family;
  }
  function posterRefreshInsight(club){
    const state=posterEnsureState(),profile=posterProfileForClub(club),familyMeta=posterFamilyMeta(state.family),coverage=posterCoverage(state);
    const set=(id,value)=>{const el=document.getElementById(id);if(el)el.textContent=value;};
    set('clubPosterRecommendedFamily',club&&profile.family?POSTER_TEMPLATE_LIBRARY[profile.family].label:'Choose a club');
    set('clubPosterRecommendedFamilyNote',club?`Recommended start for ${club.name} · ${profile.note}`:'No club selected. Nothing is being assumed.');
    set('clubPosterRecommendedEmphasis',club?profile.emphasis:'Not selected');
    set('clubPosterRecommendedDensity',club?`${profile.density} · ${profile.note}`:'Choose a club to see its usual poster DNA.');
    set('clubPosterFamilyDescription',familyMeta?familyMeta.description:'Choose a template family to see how it structures the poster.');
    set('clubPosterCoverageChip',`Core coverage · ${coverage.required}/${coverage.requiredTotal}`);
    set('clubPosterPurposeChip',posterPurposeName(state.kind));
    set('clubPosterPreviewFamily',familyMeta?familyMeta.label:'Not selected');
    set('clubPosterPreviewFamilyNote',familyMeta?familyMeta.description:'Choose a family to define the poster structure.');
    set('clubPosterPreviewMode',posterPurposeName(state.kind));
    set('clubPosterPreviewModeNote',state.kind?(club?profile.note:'Purpose selected · club not selected yet.'):'Choose a purpose to define the content hierarchy.');
    set('clubPosterPreviewCoverage',`${coverage.required}/${coverage.requiredTotal} core · ${coverage.optional}/${coverage.optionalTotal} optional`);
    set('clubPosterPreviewCoverageNote',`Variant · ${posterVariantName(state.family,state.preset)} · ${posterLogoName(state.logo)}`);
  }
  function posterRefreshForm(state){
    POSTER_FIELDS.forEach(([suffix,key])=>{const el=document.getElementById('clubPoster'+suffix);if(el&&el.value!==String(state[key]||''))el.value=state[key]||'';});
    document.getElementById('clubPosterRatio45')?.classList.toggle('active',state.ratio!=='1:1');
    document.getElementById('clubPosterRatio11')?.classList.toggle('active',state.ratio==='1:1');
  }
  window.posterGeneratorFieldChanged=function(){posterSyncFormToState();renderPosterGenerator(false);};
  window.posterGeneratorFamilyChanged=function(value){const state=posterEnsureState();state.family=value||'';state.preset='';if(typeof persistLocalState==='function')persistLocalState();renderPosterGenerator(false);};
  window.posterGeneratorClubChanged=function(value){const state=posterEnsureState();state.clubId=value||'';if(typeof persistLocalState==='function')persistLocalState();renderPosterGenerator(false);};
  window.setPosterGeneratorRatio=function(ratio){const state=posterEnsureState();state.ratio=ratio==='1:1'?'1:1':'4:5';if(typeof persistLocalState==='function')persistLocalState();renderPosterGenerator(false);};
  window.posterGeneratorAutofill=posterAutofill;
  window.resetPosterGenerator=function(){db.ui=db.ui||{};db.ui.clubPosterGenerator=posterInitialState();if(typeof persistLocalState==='function')persistLocalState();renderPosterGenerator(false);};
  window.renderPosterGenerator=function(forceRender){
    const wrap=document.getElementById('clubPosterPreview'),state=posterEnsureState(),clubs=posterSortedClubs(),club=posterClubById(state.clubId);
    // v358: selected club is the only true prerequisite for preview. Any missing
    // internal design defaults are repaired here so the UI can never say
    // "Choose a club" while a club is visibly selected on the left.
    if(club){
      const profile=posterProfileForClub(club);
      if(!state.kind)state.kind='meeting';
      if(!state.family)state.family=profile.family||'hero';
      if(!state.preset || !posterVariantList(state.family).some(v=>v[0]===state.preset)){
        state.preset=profile.preset||posterVariantList(state.family)[0]?.[0]||'hero-spotlight';
      }
      if(!state.logo)state.logo='toastmastersPosterGlobe';
      if(!state.title&&!state.verifiedMeetingDraftV725)state.title=state.theme||'Regular Meeting';
      if(!state.cta)state.cta='Guests welcome · Register now';
      if(!state.ratio)state.ratio='4:5';
    }
    const clubSelect=document.getElementById('clubPosterClub');
    if(clubSelect){const current=String(state.clubId||'');clubSelect.innerHTML='<option value="">Choose a club…</option>'+clubs.map(c=>`<option value="${svgEsc(c.id)}" data-subtitle="${svgEsc([c.area?`Area ${c.area}`:'',c.number?`Club #${hdgClubNo(c.number)}`:''].filter(Boolean).join(' · '))}">${svgEsc(c.area?c.area+' · ':'')}${svgEsc(c.name||'Club')}</option>`).join('');clubSelect.value=(current&&clubs.some(c=>String(c.id)===current))?current:'';}
    posterRefreshTemplateSelectors();posterRefreshForm(state);posterRefreshInsight(club);posterBackgroundSyncUiV365();
    const title=document.getElementById('clubPosterPreviewTitle');if(title)title.textContent=posterPreviewTitleText(state,club);
    const meta=document.getElementById('clubPosterMetaChip');if(meta)meta.textContent=state.family?`${POSTER_TEMPLATE_LIBRARY[state.family].label} · ${posterVariantName(state.family,state.preset)}`:'Awaiting setup';
    if(!wrap)return;
    if(!state.clubId)posterDesignChoicesV460();
    if(!clubs.length){wrap.innerHTML='<div class="poster-empty-preview"><strong>No club data yet</strong><span>Add or import club records first, then come back to the poster generator.</span></div>';return;}
    if(!state.clubId){wrap.innerHTML='<div class="poster-empty-preview"><strong>Choose a club to begin</strong><span>Meeting and club data will populate the live poster automatically. You can then edit any value and watch the preview update.</span></div>';return;}
    try{
      wrap.innerHTML=posterRenderSvg().svg;
      posterDesignChoicesV460();
    }catch(e){
      console.warn('Poster preview render failed',e);
      wrap.innerHTML='<div class="poster-empty-preview poster-preview-error-v358"><strong>Preview could not render</strong><span>The meeting data is loaded, but the visual renderer hit an error. Try another template family or refresh the poster.</span></div>';
    }
  };
  window.generateClubPoster=function(){
    const state=posterSyncFormToState();
    const required=[['clubPosterClub','Club',state.clubId],['clubPosterKind','Poster purpose',state.kind],['clubPosterFamily','Template family',state.family],['clubPosterPreset','Template variant',state.preset],['clubPosterLogo','Official logo',state.logo],['clubPosterTitle','Main headline / theme',state.title],['clubPosterDate','Date',state.date],['clubPosterTime','Start time',state.time],['clubPosterVenue','Venue / platform',state.venue],['clubPosterCta','Primary CTA',state.cta]];
    const missing=required.find(([,label,value])=>!String(value||'').trim());
    if(missing){alert(`${missing[1]} is required before generating the poster.`);document.getElementById(missing[0])?.focus();return;}
    renderPosterGenerator(true);
  };
  window.exportClubPosterPng=async function(){
    const state=posterEnsureState();if(!(state.clubId&&state.kind&&state.family&&state.preset&&state.logo&&state.title)){alert('Complete and generate the poster before exporting.');return;}
    const bundle=posterRenderSvg();try{const blob=await (typeof igSvgToPngBlob==='function'?igSvgToPngBlob(bundle.svg,bundle.width,bundle.height):Promise.reject(new Error('PNG export is unavailable')));if(typeof downloadBlob==='function')downloadBlob(bundle.filename,blob,'image/png');}catch(e){alert(`Could not export poster PNG: ${e.message||e}`);}
  };
  window.openClubPosterGenerator=function(){history.replaceState(null,'','#community');if(typeof window._activateDashboardFromHash==='function')window._activateDashboardFromHash();if(typeof showCommunityPanel==='function')showCommunityPanel('poster');renderPosterGenerator(false);window.scrollTo({top:0,left:0,behavior:'auto'});};
  window.exportIgSchedulePng=async function(pageIndex=s.page){const pp=pages(),idx=Math.max(0,Math.min(pp.length-1,pageIndex)),svg=currentSvg(pp[idx],idx,pp.length),w=1080,h=s.ratio==='1:1'?1080:1350;try{const blob=await igSvgToPngBlob(svg,w,h),d=igParseIso(s.date),stamp=s.mode==='calendar'?`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`:(s.mode==='upcoming'?s.date:(s.period==='month'?`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`:igIso(igMonday(d))));downloadBlob(`Division-G-IG_${s.mode}_${stamp}${pp.length>1?`_p${idx+1}`:''}.png`,blob,'image/png')}catch(e){alert(`Could not export PNG: ${e.message||e}`)}};
  window.exportAllIgSchedulePng=async function(){const pp=pages();if(pp.length===1){await exportIgSchedulePng(0);return}if(typeof JSZip!=='undefined'){try{const zip=new JSZip(),w=1080,h=s.ratio==='1:1'?1080:1350;for(let i=0;i<pp.length;i++){const blob=await igSvgToPngBlob(currentSvg(pp[i],i,pp.length),w,h);zip.file(`Division-G-IG_${s.mode}_p${i+1}.png`,blob)}const output=await zip.generateAsync({type:'blob',compression:'DEFLATE'});downloadBlob(`Division-G-IG_${s.mode}_carousel.zip`,output,'application/zip');return}catch(e){console.warn(e)}}for(let i=0;i<pp.length;i++){await exportIgSchedulePng(i);if(i<pp.length-1)await new Promise(r=>setTimeout(r,450))}};
  window.copyIgScheduleCaption=async function(){/* v600: captionText() never existed here; use the current caption builder */const text=window.igScheduleCaptionText();try{await navigator.clipboard.writeText(text);typeof showDataSafetyNotice==='function'&&showDataSafetyNotice('Caption copied.','good')}catch(_){const ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);ta.select();const ok=document.execCommand('copy');ta.remove();typeof showDataSafetyNotice==='function'&&showDataSafetyNotice(ok?'Caption copied.':'Could not copy the caption. Select it and copy it by hand.',ok?'good':'warn')}};
  setTimeout(()=>{try{renderIgScheduleGenerator()}catch(e){console.warn('IG v352 init',e)}},0);
})();

/* ===== script v355-poster-automation-script ===== */
(function(){
  const baseRender=window.renderPosterGenerator;
  const baseGenerate=window.generateClubPoster;
  const baseExport=window.exportClubPosterPng;
  const keys=['clubId','meetingRecordId','kind','family','preset','title','subtitle','theme','wordOfDay','pronunciation','definition','meetingNumber','formatLabel','date','time','endTime','venue','cta','registerUrl','description','footer','fee','dressCode','speakerName','speakerRole','contactName','contactValue','instagram','badgeText','secondaryBrandLine','locationNote','logo','ratio'];
  function st(){db.ui=db.ui||{};db.ui.clubPosterGenerator=db.ui.clubPosterGenerator||{};keys.forEach(k=>{if(db.ui.clubPosterGenerator[k]===undefined)db.ui.clubPosterGenerator[k]=(k==='ratio'?'4:5':'')});return db.ui.clubPosterGenerator;}
  function clubs(){return [...(typeof roleClubs==='function'?roleClubs():(db.clubs||[]))].sort((a,b)=>String(a.area||'').localeCompare(String(b.area||''))||String(a.name||'').localeCompare(String(b.name||'')));}
  function clubById(id){return (db.clubs||[]).find(c=>String(c.id)===String(id));}
  function profile(club){
    const name=String(club?.name||'').toLowerCase();
    if(/surabaya/.test(name))return ['structured','structured-grid'];
    if(/eagle/.test(name))return ['structured','structured-column'];
    if(/malang/.test(name))return ['speaker','speaker-session'];
    if(/bali trainers|coaches|btc/.test(name))return ['hero','hero-object'];
    if(/bali speakers/.test(name))return ['editorial','editorial-airy'];
    if(/denpasar bahasa/.test(name))return ['community','community-watercolor'];
    if(/magical/.test(name))return ['community','community-lifestyle'];
    if(/makassar/.test(name))return ['hero','hero-story'];
    if(/canggu/.test(name))return ['hero','hero-spotlight'];
    return ['hero','hero-spotlight'];
  }
  function p(club){try{return typeof publicClubProfile==='function'?publicClubProfile(club):(club?.publicProfile||{})}catch(_){return club?.publicProfile||{}}}
  function time24(value){
    const raw=String(value||'').trim();if(!raw)return '';
    if(/^\d{2}:\d{2}$/.test(raw))return raw;
    const m=raw.match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/i);if(!m)return '';
    let h=Number(m[1]),min=Number(m[2]||0);const ap=String(m[3]||'').toUpperCase();if(ap==='PM'&&h<12)h+=12;if(ap==='AM'&&h===12)h=0;
    return `${String(h).padStart(2,'0')}:${String(min).padStart(2,'0')}`;
  }
  function posterRecordContentScore(r){
    if(!r)return 0;
    const wod=r.wordOfDay||{};
    return [r.theme,wod.word,wod.pronunciation,wod.definition,r.venue,r.meetingNumber,r.education?.speaker,r.education?.title,r.education?.description,r.posterHints?.fee,r.posterHints?.dressCode].filter(v=>String(v||'').trim()).length
      + Math.min(3,(r.speakers||[]).filter(s=>String(s?.name||'').trim()).length)
      + Math.min(2,Object.values(r.roles||{}).filter(v=>String(v||'').trim()).length);
  }
  function posterRecordSourceLabel(r,mergedSchedule=false){
    const type=String(r?.source?.type||'').toLowerCase();
    const incomplete=!!(r?.source?.partial||(r?.warnings||[]).length);
    if(type.includes('whatsapp'))return `${incomplete?'WhatsApp draft':'WhatsApp Agenda'}${mergedSchedule?' + club schedule':''}`;
    if(type.includes('excel'))return `${incomplete?'Agenda draft':'Agenda record'}${mergedSchedule?' + club schedule':''}`;
    if(type==='club-schedule')return 'Recurring club schedule';
    return `${incomplete?'Agenda draft':'Agenda record'}${mergedSchedule?' + club schedule':''}`;
  }
  function posterScheduleFallback(club){
    let d={};
    try{if(typeof agendaClubDefaults==='function')d=agendaClubDefaults(club)||{};}catch(_){d={};}
    const pub=p(club);
    return {
      meetingDate:d.meetingDate||'',startTime:pub.startTime||meetingTimeLabel(pub.meetingSchedule||''),endTime:d.endTime||'',venue:d.venue||pub.locationTitle||pub.publicLocation||pub.locationAddress||'',
      timezone:d.timezone||pub.timezone||'',mode:d.mode||pub.meetingMode||'',clubNumber:club?.number||'',clubName:club?.name||'',area:club?.area||''
    };
  }
  function posterMergePartialRecord(club,raw){
    const rec={...(raw||{})};
    rec.wordOfDay={...(raw?.wordOfDay||{})};
    rec.posterHints={...(raw?.posterHints||{})};
    const fb=posterScheduleFallback(club);
    let mergedSchedule=false;
    ['startTime','endTime','venue','timezone','mode'].forEach(k=>{if(!String(rec[k]||'').trim()&&String(fb[k]||'').trim()){rec[k]=fb[k];mergedSchedule=true;}});
    rec.clubNumber=rec.clubNumber||fb.clubNumber;rec.clubName=rec.clubName||fb.clubName;rec.area=rec.area||fb.area;
    rec._posterMergedSchedule=mergedSchedule;
    rec._posterSourceLabel=posterRecordSourceLabel(raw,mergedSchedule);
    rec._posterContentScore=posterRecordContentScore(raw);
    return rec;
  }
  function meetingRows(club){
    if(!club)return [];
    let rawRows=[];
    try{if(typeof agendaRecordsForClub==='function')rawRows=agendaRecordsForClub(club.number)||[];}catch(_){rawRows=[]}
    const today=new Date().toISOString().slice(0,10);
    const rows=rawRows.map(r=>posterMergePartialRecord(club,r));
    const out=rows.map((r,i)=>{
      const raw=rawRows[i]||r;
      const imported=Date.parse(raw?.source?.importedAt||'')||0;
      const sourceLabel=r._posterSourceLabel||posterRecordSourceLabel(raw,r._posterMergedSchedule);
      const contentScore=r._posterContentScore||0;
      const date=String(r.meetingDate||'');
      const future=date&&date>=today;
      const whatsapp=/whatsapp/i.test(String(raw?.source?.type||''));
      const recentWhatsapp=whatsapp&&imported&&(Date.now()-imported)<1000*60*60*24*30;
      const priority=(future?100:0)+(recentWhatsapp?35:0)+contentScore*3+(date?5:0);
      return {id:String(raw.id),record:r,rawRecord:raw,label:`${date?formatDate(date):'Undated draft'}${r.theme?` · ${r.theme}`:r.wordOfDay?.word?` · WoD: ${r.wordOfDay.word}`:''}`,subtitle:`${sourceLabel}${contentScore?` · ${contentScore} useful field${contentScore===1?'':'s'}`:''}`,priority,imported};
    });
    // Add a schedule-only fallback only when no saved record already resolves to that same next date.
    try{
      const d=posterScheduleFallback(club);
      if(d?.meetingDate&&!out.some(x=>x.record?.meetingDate===d.meetingDate))out.push({id:`schedule:${club.number}:${d.meetingDate}`,record:{...d,theme:'',wordOfDay:{word:'',pronunciation:'',definition:''},source:{type:'club-schedule'},_posterSourceLabel:'Recurring club schedule',_posterContentScore:0},label:`${formatDate(d.meetingDate)} · Next scheduled meeting`,subtitle:'Recurring club schedule · basic meeting information',priority:90,imported:0});
    }catch(_){ }
    return out.sort((a,b)=>b.priority-a.priority||String(a.record?.meetingDate||'').localeCompare(String(b.record?.meetingDate||''))||b.imported-a.imported);
  }
  function formatDate(iso){try{const d=new Date(`${iso}T12:00:00`);return isNaN(d)?String(iso||''):d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});}catch(_){return String(iso||'')}}
  function recordFor(club,id){return meetingRows(club).find(x=>x.id===String(id))||null;}
  function applyClubAndMeeting(club,item,clearRegistration,s=st()){
    if(!club)return;
    s.preparedSpeakersV725=(item?.record?.speakers||[]).map(speaker=>({
      name:agendaMeetingPersonName(speaker.name,item.record)||agendaPrintValue(speaker.name),
      title:agendaPrintValue(speaker.title)
    })).filter(speaker=>speaker.name||speaker.title);
    const rec=item?.record||{};const pub=p(club);const [family,preset]=profile(club);const wod=rec.wordOfDay||{};const hints=rec.posterHints||{};
    if(clearRegistration)s.registerUrl='';
    s.clubId=club.id;s.meetingRecordId=item?.id||'';s.kind='meeting';/* v513: purpose is the user's choice; an education speaker no longer forces Speaker */s.family=family;s.preset=preset;s.logo='toastmastersPosterGlobe';
    const themeParts=agendaThemePartsV424(rec.theme);
    s.title=themeParts.title||(item?.rawRecord?'':'Regular Meeting');
    s.subtitle=themeParts.subtitle||''; /* v485: subtitle only comes from the theme itself, never the meeting mode or speech title */
    s.theme=String(rec.theme||'').trim();s.wordOfDay=String(wod.word||'').trim();s.pronunciation=String(wod.pronunciation||'').trim();s.definition=String(wod.definition||'').trim();
    s.meetingNumber=String(rec.meetingNumber||'').trim();s.formatLabel=String(rec.mode||'').trim()||`${rec.timezone?`${rec.timezone} · `:''}Regular Meeting`;
    s.date=String(rec.meetingDate||'').slice(0,10);s.time=time24(rec.startTime||pub.startTime||'');s.endTime=time24(rec.endTime||'');s.venue=String(rec.venue||pub.locationTitle||pub.publicLocation||pub.locationAddress||'').trim();
    s.cta=s.cta||'Guests welcome · Register now';s.description=String(rec.education?.description||'').trim();s.footer=String(pub.meetingSchedule||pub.instagram||'').trim();
    s.fee=String(hints.fee||s.fee||'').trim();s.dressCode=String(hints.dressCode||s.dressCode||'').trim();s.badgeText=String(hints.badgeText||s.badgeText||'').trim();
    {/* v487: the featured person is the Toastmaster of the Meeting (usually) or the Educational speaker, never other roles */
     const nm=v=>{if(!v)return '';let n='';try{n=agendaMeetingPersonName(v,rec)||agendaPrintValue(v);}catch(_){n=typeof v==='string'?v:(v.name||'');}n=String(n||'').replace(/\s*\(.*\)\s*$/,'').trim();return /^(none|unassigned|not assigned|n\/?a|nil|tbc|tba|-)$/i.test(n)?'':n;};
     s.v487Tom=nm(rec.roles?.tom);s.v487Edu=(String(rec.education?.speaker||'').trim()+(rec.education?.club&&rec.education?.speaker?' from '+rec.education.club:'')).trim();
     const useEdu=s.v487Feature==='edu'&&s.v487Edu;s.speakerName=useEdu?s.v487Edu:(s.v487Tom||s.v487Edu||'');s.speakerRole=s.speakerName?((useEdu||(!s.v487Tom&&s.v487Edu))?'Educational Speaker':'Toastmaster of the Meeting'):'';}s.contactName='Contact';s.contactValue=String(pub.posterContactValue||pub.primaryContact||'').trim();s.instagram=String(pub.instagram||'').trim();s.secondaryBrandLine=String(pub.publicTagline||pub.calendarBrand?.title||'').trim();s.locationNote=String(pub.publicLocation||pub.locationTitle||'').trim();
    s.dataSourceLabel=String(item?.subtitle||rec._posterSourceLabel||'').trim();
  }
  const meetingFieldsV725=[
    ['Club',['clubDisplayNameV725']], ['Date',['date']], ['Start time',['time']], ['End time',['endTime']], ['Venue',['venue']],
    ['Theme',['title','subtitle','theme']], ['Prepared speakers',['preparedSpeakersV725']],
    ['Word of the Day',['wordOfDay','pronunciation','definition']]
  ];
  function draftStoreV725(){
    return db.ui.posterMeetingDraftsV725 ||= {};
  }
  function stashPosterDraftV725(s){
    if(s.meetingRecordId)draftStoreV725()['meeting:'+s.meetingRecordId]=s;
  }
  function seedPosterV725(club,item,ratio){
    const seed={ratio:ratio||'4:5'};
    applyClubAndMeeting(club,item,true,seed);
    seed.clubDisplayNameV725=club.name||'';
    return seed;
  }
  function meetingSnapshotV725(seed){
    return Object.fromEntries(meetingFieldsV725.flatMap(([,keys])=>keys.map(key=>[key,seed[key]])));
  }
  function loadPosterDraftV725(club,item){
    const previous=st();
    const key='meeting:'+item.id;
    let draft=previous;
    if(String(previous.clubId)!==String(club.id)||previous.meetingRecordId!==item.id){
      stashPosterDraftV725(previous);
      const parked=db.ui.memberPosterDraft;
      const stored=draftStoreV725()[key];
      const isParked=parked?.meetingRecordId===item.id&&String(parked.clubId)===String(club.id);
      const isStored=stored?.meetingRecordId===item.id&&String(stored.clubId)===String(club.id);
      draft=(isStored?stored:null)||(isParked?parked:seedPosterV725(club,item,previous.ratio));
      if(isParked)delete db.ui.memberPosterDraft;
      delete draftStoreV725()[key];
      db.ui.clubPosterGenerator=draft;
    }
    if(draft.verifiedMeetingDraftV725===item.id)return draft;
    const seed=seedPosterV725(club,item,draft.ratio);
    const baseline=meetingSnapshotV725(seed);
    // Older state can have the right ID with another meeting's values.
    // Preserve design choices and editable copy when the saved date agrees with its source.
    if((draft.date||'')!==(draft.agendaSnapshotV725?.date??seed.date)||
       (draft.agendaSnapshotV725?.date??seed.date)!==seed.date){
      Object.assign(draft,baseline,{
        agendaSnapshotV725:baseline,
        description:seed.description,meetingNumber:seed.meetingNumber,formatLabel:seed.formatLabel,
        speakerName:seed.speakerName,speakerRole:seed.speakerRole,v487Tom:seed.v487Tom,v487Edu:seed.v487Edu,
        personPhoto:''
      });
    }
    draft.preparedSpeakersV725 ??= seed.preparedSpeakersV725;
    draft.clubDisplayNameV725 ??= seed.clubDisplayNameV725;
    draft.agendaSnapshotV725 ??= baseline;
    draft.verifiedMeetingDraftV725=item.id;
    return draft;
  }
  function posterChangesV725(){
    const s=st(),club=clubById(s.clubId),item=club&&recordFor(club,s.meetingRecordId);
    if(!item||!meetingClubAllowedV725(club.number)||!s.agendaSnapshotV725)return [];
    const latest=seedPosterV725(club,item,s.ratio);
    return meetingFieldsV725.filter(([,keys])=>keys.some(key=>
      JSON.stringify(s.agendaSnapshotV725[key])!==JSON.stringify(latest[key])
    )).map(([label,keys])=>({label,values:Object.fromEntries(keys.map(key=>[key,latest[key]]))}));
  }
  window.posterMeetingV725={
    open(record){
      const club=(db.clubs||[]).find(c=>normalized(c.number)===normalized(record.clubNumber));
      const item=club&&recordFor(club,record.id);
      if(!item)return;
      loadPosterDraftV725(club,item);
      persistLocalState();
      window.renderPosterGenerator(true);
    },
    changes:posterChangesV725,
    uploadTarget(draft){
      const live=st();
      if(!draft)return null;
      if(live.meetingRecordId===draft.meetingRecordId&&live.clubId===draft.clubId)return live;
      return draft.meetingRecordId?draftStoreV725()['meeting:'+draft.meetingRecordId]:null;
    },
    speakers(){return st().preparedSpeakersV725||[];},
    setSpeakers(rows){st().preparedSpeakersV725=rows;},
    apply(labels,keepCopy){
      const s=st();
      for(const {label,values} of posterChangesV725()){
        if(!labels.includes(label))continue;
        Object.assign(s.agendaSnapshotV725,values);
        if(!keepCopy)Object.assign(s,values);
      }
      persistLocalState();
      window.renderPosterGenerator(true);
    }
  };
  function syncMeetingPicker(){
    const s=st(),club=clubById(s.clubId),sel=document.getElementById('clubPosterMeeting');if(!sel)return;
    if(!club){sel.disabled=true;sel.innerHTML='<option value="">Choose a club first…</option>';return;}
    const rows=meetingRows(club);sel.disabled=false;sel.innerHTML='<option value="">Choose meeting…</option>'+rows.map(x=>`<option value="${String(x.id).replace(/&/g,'&amp;').replace(/"/g,'&quot;')}" data-subtitle="${String(x.subtitle||'').replace(/&/g,'&amp;').replace(/"/g,'&quot;')}">${String(x.label||'Meeting').replace(/&/g,'&amp;').replace(/</g,'&lt;')}</option>`).join('');
    if(rows.some(x=>x.id===s.meetingRecordId))sel.value=s.meetingRecordId;else sel.value='';
    const current=rows.find(x=>x.id===s.meetingRecordId);
    const src=document.getElementById('clubPosterMeetingSource');if(src)src.textContent=current?`${current.subtitle}. Missing meeting details are filled from the club schedule/profile; registration stays manual.`:'Choose a meeting or WhatsApp draft to load its known details.';
  }
  function loadedSummary(){
    const s=st(),club=clubById(s.clubId),item=club?recordFor(club,s.meetingRecordId):null;
    const set=(id,v)=>{const el=document.getElementById(id);if(el)el.textContent=v||'—'};
    set('clubPosterLoadedTitle',club?(item?`${club.name} · ${item.label}`:club.name):'Choose a club to begin');
    set('clubPosterLoadedTheme',[s.title&&s.title!=='Regular Meeting'?s.title:'Regular Meeting',s.subtitle].filter(Boolean).join(': '));
    const roles=item?.record?.roles||{};
    const team=[['TOM',roles.tom],['TTM',roles.ttm],['GE',roles.ge],['Documentation',roles.documentation],['Registration',roles.registration],['Befriend Guest',roles.guestGreeter]].filter(([,value])=>{const name=agendaPrintValue(value);return name&&!agendaIsPlaceholder(name)&&!/^(none|unassigned|not assigned|n\/?a|nil)$/i.test(name);});
    let review=document.getElementById('posterMeetingTeamV460');const host=document.getElementById('clubPosterLoadedSummary');
    if(!review&&host){review=document.createElement('div');review.id='posterMeetingTeamV460';host.appendChild(review);}
    if(review){review.hidden=!team.length;review.replaceChildren(...team.map(([label,value])=>{const row=document.createElement('div'),role=document.createElement('span'),name=document.createElement('strong');role.textContent=label;name.textContent=agendaMeetingPersonName(value,item.record)||agendaPrintValue(value);row.append(role,name);return row;}));}
    set('clubPosterLoadedDate',[s.date?formatDate(s.date):'',s.time||''].filter(Boolean).join(' · '));set('clubPosterLoadedVenue',s.venue);set('clubPosterLoadedWod',s.wordOfDay);
    const tag=document.getElementById('clubPosterLoadedStatus');if(tag){const ready=!!(club&&item);tag.textContent=ready?(item?.record?._posterMergedSchedule?'MERGED':'READY'):'WAITING';tag.className=`product-tag ${ready?'product-tag-official':'product-tag-editable'}`;}
    const mode=document.getElementById('clubPosterPreviewMode');if(mode)mode.textContent=item?(item.record?._posterSourceLabel||item.subtitle||'Agenda record'):'—';
    const note=document.getElementById('clubPosterPreviewModeNote');if(note)note.textContent=item?`${item.subtitle}. Empty fields can be completed from club schedule/profile data.`:'Choose a meeting to load data.';
  }
  function choosePreferred(club){
    const rows=meetingRows(club);if(!rows.length)return null;
    // Highest priority goes to recent WhatsApp/Agenda content with useful creative fields,
    // even when date/time had to be merged from the recurring club schedule.
    const rich=rows.find(x=>x.record?._posterContentScore>=1 && x.priority>=100);
    if(rich)return rich;
    try{if(typeof agendaPreferredRecordForClub==='function'){const pref=agendaPreferredRecordForClub(club.number);if(pref){const hit=rows.find(x=>x.id===String(pref.id));if(hit)return hit;}}}catch(_){ }
    return rows[0];
  }
  window.posterGeneratorClubChanged=function(value){
    const previous=st();
    stashPosterDraftV725(previous);
    db.ui.clubPosterGenerator={ratio:previous.ratio||'4:5',clubId:value||''};
    const s=st();
    if(!value){db.ui.clubPosterGenerator={ratio:'4:5'};try{persistLocalState?.()}catch(_){ }window.renderPosterGenerator(false);return;}
    const club=clubById(value),item=choosePreferred(club);if(item)loadPosterDraftV725(club,item);else{s.clubId=value;const [family,preset]=profile(club);s.kind='meeting';s.family=family;s.preset=preset;s.logo='toastmastersPosterGlobe';s.title='Regular Meeting';s.cta='Guests welcome · Register now';s.venue=String(p(club).locationTitle||p(club).publicLocation||'');}
    persistLocalState();
    window.renderPosterGenerator(true);
  };
  window.posterGeneratorMeetingChanged=function(value){
    const s=st(),club=clubById(s.clubId);if(!club)return;
    const item=recordFor(club,value);
    if(item)loadPosterDraftV725(club,item);
    else if(!value){stashPosterDraftV725(s);db.ui.clubPosterGenerator={ratio:s.ratio,clubId:s.clubId};}
    persistLocalState();window.renderPosterGenerator(true);
  };
  window.posterGeneratorReloadDatabase=function(){window.hdgV725?.reviewPosterUpdates();};
  window.resetPosterGenerator=function(){db.ui=db.ui||{};db.ui.clubPosterGenerator={ratio:'4:5'};try{persistLocalState?.()}catch(_){ }window.renderPosterGenerator(false);};
  window.renderPosterGenerator=function(force){
    const s=st(),clubForDraft=clubById(s.clubId);
    const item=clubForDraft&&s.meetingRecordId&&s.verifiedMeetingDraftV725!==s.meetingRecordId&&recordFor(clubForDraft,s.meetingRecordId);
    if(item&&meetingClubAllowedV725(clubForDraft.number))loadPosterDraftV725(clubForDraft,item);
    try{baseRender?.(!!s.clubId&&!!s.meetingRecordId);}catch(e){console.warn('Poster base render',e);}
    syncMeetingPicker();loadedSummary();
    const club=clubById(s.clubId);if(!club){const wrap=document.getElementById('clubPosterPreview');if(wrap)wrap.innerHTML='<div class="poster-empty-preview"><strong>Choose a club to begin</strong><span>The poster will use saved meeting and club data automatically. Registration remains manual.</span></div>';}
  };
  window.generateClubPoster=function(){const s=st();if(!s.clubId){alert('Choose a club first.');document.getElementById('clubPosterClub')?.focus();return;}window.posterLiveSyncV357?.(true);window.renderPosterGenerator(true);};
  window.exportClubPosterPng=async function(){const s=st();if(!s.clubId){alert('Choose a club before exporting.');document.getElementById('clubPosterClub')?.focus();return;}window.posterLiveSyncV357?.(true);try{return await baseExport?.()}catch(e){alert(`Could not export poster PNG: ${e.message||e}`)}};
  // one-time migration from earlier poster prototypes: blank it once so BTC/old selections do not reappear.
  db.ui=db.ui||{};if(!db.ui.posterAutomationV355Migrated){db.ui.posterAutomationV355Migrated=true;db.ui.clubPosterGenerator={ratio:'4:5'};try{persistLocalState?.()}catch(_){ }}
  setTimeout(()=>{try{window.renderPosterGenerator(false)}catch(e){console.warn('Poster v355 init',e)}},0);
})();

/* ===== script v357-live-poster-preview-script ===== */
(function(){
  const FIELD_MAP={
    clubPosterKind:'kind',clubPosterFamily:'family',clubPosterPreset:'preset',clubPosterLogo:'logo',
    clubPosterTitle:'title',clubPosterSubtitle:'subtitle',clubPosterTheme:'theme',clubPosterWordOfDay:'wordOfDay',
    clubPosterPronunciation:'pronunciation',clubPosterDefinition:'definition',clubPosterMeetingNumber:'meetingNumber',
    clubPosterFormatLabel:'formatLabel',clubPosterDate:'date',clubPosterTime:'time',clubPosterEndTime:'endTime',
    clubPosterVenue:'venue',clubPosterCta:'cta',clubPosterRegisterUrl:'registerUrl',clubPosterDescription:'description',
    clubPosterFooter:'footer',clubPosterFee:'fee',clubPosterDressCode:'dressCode',clubPosterSpeakerName:'speakerName',
    clubPosterSpeakerRole:'speakerRole',clubPosterContactName:'contactName',clubPosterContactValue:'contactValue',
    clubPosterInstagram:'instagram',clubPosterBadgeText:'badgeText',clubPosterSecondaryBrandLine:'secondaryBrandLine',
    clubPosterLocationNote:'locationNote'
  };
  let liveTimer=0;
  function state(){db.ui=db.ui||{};db.ui.clubPosterGenerator=db.ui.clubPosterGenerator||{ratio:'4:5'};return db.ui.clubPosterGenerator;}
  function syncFields(persist){
    const s=state();
    Object.entries(FIELD_MAP).forEach(([id,key])=>{const el=document.getElementById(id);if(el)s[key]=el.value;});
    if(!s.ratio)s.ratio='4:5';
    if(persist){try{if(typeof persistLocalState==='function')persistLocalState();}catch(_){}}
    return s;
  }
  function markLive(updating){
    const stage=document.getElementById('clubPosterPreview');
    const chip=document.getElementById('clubPosterMetaChip');
    stage?.classList.toggle('poster-live-updating-v357',!!updating);
    if(chip){chip.classList.add('poster-live-chip-v357');if(!updating && !chip.textContent.trim())chip.textContent='LIVE PREVIEW';}
  }
  function refreshNow(persist){
    clearTimeout(liveTimer);
    liveTimer=0;
    syncFields(!!persist);
    markLive(true);
    try{window.renderPosterGenerator?.(true);}catch(e){console.warn('Poster live preview',e);}
    requestAnimationFrame(()=>markLive(false));
  }
  window.posterLiveSyncV357=function(persist){refreshNow(!!persist);};
  window.posterGeneratorFieldChanged=function(event){
    syncFields(false);
    // The title split on blur can use the refresh already scheduled by typing.
    if(event?.type==='change' && liveTimer)return;
    clearTimeout(liveTimer);
    liveTimer=setTimeout(()=>refreshNow(true),event?.type==='input'?1000:70);
  };
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden && liveTimer)syncFields(true);
  });
  const previousFamily=window.posterGeneratorFamilyChanged;
  window.posterGeneratorFamilyChanged=function(value){
    const s=state();s.family=value||'';s.preset='';
    try{previousFamily?.(value);}catch(_){ }
    clearTimeout(liveTimer);liveTimer=setTimeout(()=>refreshNow(true),30);
  };
  const previousRatio=window.setPosterGeneratorRatio;
  window.setPosterGeneratorRatio=function(ratio){
    try{previousRatio?.(ratio);}catch(_){const s=state();s.ratio=ratio==='1:1'?'1:1':'4:5';}
    clearTimeout(liveTimer);liveTimer=setTimeout(()=>refreshNow(true),30);
  };
  const previousClub=window.posterGeneratorClubChanged;
  window.posterGeneratorClubChanged=function(value){
    try{previousClub?.(value);}finally{clearTimeout(liveTimer);liveTimer=setTimeout(()=>refreshNow(true),60);}
  };
  const previousMeeting=window.posterGeneratorMeetingChanged;
  window.posterGeneratorMeetingChanged=function(value){
    try{previousMeeting?.(value);}finally{clearTimeout(liveTimer);liveTimer=setTimeout(()=>refreshNow(true),60);}
  };
  const oldRender=window.renderPosterGenerator;
  window.renderPosterGenerator=function(force){
    try{oldRender?.(true);}catch(e){console.warn('Poster render v357',e);}
    const chip=document.getElementById('clubPosterMetaChip');
    if(chip){chip.classList.add('poster-live-chip-v357');if(!state().clubId)chip.textContent='LIVE PREVIEW';}
  };
  document.addEventListener('DOMContentLoaded',()=>{setTimeout(()=>{try{window.renderPosterGenerator?.(true);}catch(_){}},0);});
})();

/* ===== script v359-poster-runtime-repair-script ===== */
(function(){
  const DEFAULT_VARIANT={
    hero:'hero-spotlight',
    structured:'structured-grid',
    editorial:'editorial-airy',
    community:'community-soft',
    speaker:'speaker-portrait',
    branded:'branded-bold'
  };
  function state(){
    try{
      db.ui=db.ui||{};
      db.ui.clubPosterGenerator=db.ui.clubPosterGenerator||{ratio:'4:5'};
      return db.ui.clubPosterGenerator;
    }catch(_){return null;}
  }
  function repair(){
    const s=state();
    if(!s)return;
    if(s.clubId){
      if(!s.kind)s.kind='meeting';
      if(!s.logo)s.logo='toastmastersPosterGlobe';
      if(!s.ratio)s.ratio='4:5';
      if(s.family && (!s.preset || !String(s.preset).startsWith(`${s.family}-`))){
        s.preset=DEFAULT_VARIANT[s.family]||'';
      }
      if(!s.cta)s.cta='Guests welcome · Register now';
    }
    const preset=document.getElementById('clubPosterPreset');
    if(preset && s.preset && [...preset.options].some(o=>o.value===s.preset))preset.value=s.preset;
    const logo=document.getElementById('clubPosterLogo');
    if(logo && s.logo && [...logo.options].some(o=>o.value===s.logo))logo.value=s.logo;
  }

  const previousRender=window.renderPosterGenerator;
  window.renderPosterGenerator=function(force){
    repair();
    const result=previousRender?.(force);
    repair();
    const s=state();
    const chip=document.getElementById('clubPosterMetaChip');
    if(chip&&s?.family&&s?.preset){
      const familyNames={hero:'Hero Concept',structured:'Structured Event Flyer',editorial:'Minimal Editorial',community:'Community / Soft Illustrated',speaker:'Speaker / Featured Session',branded:'Club Branded Promo'};
      const variantNames={
        'hero-spotlight':'Spotlight Hero','hero-story':'Story Illustration','hero-object':'Object Metaphor',
        'structured-grid':'Grid Flyer','structured-column':'Info Column','structured-campaign':'Campaign Flyer',
        'editorial-airy':'Airy Editorial','editorial-split':'Split Editorial','editorial-headline':'Headline Focus',
        'community-soft':'Soft Community','community-watercolor':'Watercolor Mood','community-lifestyle':'Lifestyle Invite',
        'speaker-portrait':'Speaker Portrait','speaker-session':'Session Spotlight','speaker-duo':'Dual Speaker',
        'branded-bold':'Bold Promo','branded-ribbon':'Ribbon Promo','branded-classic':'Classic Club Promo'
      };
      chip.textContent=`${familyNames[s.family]||s.family} · ${variantNames[s.preset]||s.preset}`;
    }
    return result;
  };

  const previousFamily=window.posterGeneratorFamilyChanged;
  window.posterGeneratorFamilyChanged=function(value){
    const s=state();
    if(s){s.family=value||'';s.preset=value?(DEFAULT_VARIANT[value]||''):'';}
    try{previousFamily?.(value);}catch(e){console.warn('Poster family change',e);}
    if(s&&value&&!s.preset)s.preset=DEFAULT_VARIANT[value]||'';
    setTimeout(()=>window.renderPosterGenerator?.(true),0);
  };

  const previousClub=window.posterGeneratorClubChanged;
  window.posterGeneratorClubChanged=function(value){
    try{previousClub?.(value);}finally{setTimeout(()=>{repair();window.renderPosterGenerator?.(true);},0);}
  };

  document.addEventListener('DOMContentLoaded',()=>setTimeout(()=>{repair();try{window.renderPosterGenerator?.(true);}catch(e){console.warn('Poster v359 init',e);}},0));
})();

/* ===== script v360-shared-agenda-poster-context-script ===== */
(function(){
  let syncing=false;
  const now=()=>Date.now();
  function ctx(){
    db.ui=db.ui||{};
    db.ui.sharedMeetingContext=db.ui.sharedMeetingContext||{clubNumber:'',agendaRecordId:'',posterMeetingId:'',meetingDate:'',source:'',updatedAt:0};
    return db.ui.sharedMeetingContext;
  }
  function persist(){try{if(typeof persistLocalState==='function')persistLocalState();}catch(_){}}
  function clubById(id){return (db.clubs||[]).find(c=>String(c.id)===String(id))||null;}
  function agendaRecord(id){try{return (typeof agendaStore==='function'?agendaStore():[]).find(r=>String(r?.id)===String(id))||null;}catch(_){return null;}}
  function posterState(){db.ui=db.ui||{};db.ui.clubPosterGenerator=db.ui.clubPosterGenerator||{ratio:'4:5'};return db.ui.clubPosterGenerator;}
  function posterClubNumber(){const s=posterState(),club=clubById(s.clubId);return club?.number||'';}
  function setContext(data,source){
    if(syncing)return ctx();
    const c=ctx();
    Object.assign(c,{...data,source:source||c.source||'',updatedAt:now()});
    persist();
    refreshLinkUI();
    return c;
  }
  function agendaCurrentExact(){
    return communityAgendaCurrentRecord();
  }
  function refreshLinkUI(){
    const c=ctx(),s=posterState(),club=clubById(s.clubId);
    const status=document.getElementById('clubPosterAgendaLinkStatus');
    const btn=document.getElementById('clubPosterOpenAgendaBtn');
    const hasPosterMeeting=!!(club&&s.meetingRecordId);
    if(status){
      if(!club)status.textContent='Waiting for a meeting';
      else if(String(s.meetingRecordId||'').startsWith('schedule:'))status.textContent='Recurring schedule · open Agenda to create/link the draft';
      else if(agendaRecord(s.meetingRecordId))status.textContent='Linked to the same central Agenda record';
      else if(hasPosterMeeting)status.textContent='Meeting selected · Agenda link will resolve when opened';
      else status.textContent='Choose a meeting to link Agenda and Poster';
    }
    if(btn)btn.disabled=!hasPosterMeeting;
    const linked=!!(c.clubNumber&&(c.agendaRecordId||c.posterMeetingId));
    document.querySelectorAll('#communityPanelAgenda .agenda-source-badge,#communityPanelPoster .agenda-source-badge').forEach(el=>el.classList.toggle('is-shared-meeting-v360',linked));
  }
  function adoptAgendaInPoster(record){
    if(!record||syncing||!meetingClubAllowedV725(record.clubNumber))return;
    syncing=true;
    try{window.posterMeetingV725.open(record);}
    finally{syncing=false;}
    refreshLinkUI();
  }

  const baseAgendaSelect=window.selectCommunityAgendaMeeting;
  if(typeof baseAgendaSelect==='function'){
    window.selectCommunityAgendaMeeting=function(id){
      const result=baseAgendaSelect.apply(this,arguments);
      if(!syncing){
        const record=result&&agendaCurrentExact();
        if(record){
          setContext({clubNumber:record.clubNumber||'',agendaRecordId:record.id||'',posterMeetingId:record.id||'',meetingDate:record.meetingDate||''},'agenda');
        }
      }
      refreshLinkUI();
      return result;
    };
  }

  const basePosterClub=window.posterGeneratorClubChanged;
  if(typeof basePosterClub==='function'){
    window.posterGeneratorClubChanged=function(value){
      const result=basePosterClub.apply(this,arguments);
      if(!syncing){
        const s=posterState(),club=clubById(s.clubId);
        if(club&&s.meetingRecordId){
          const rec=agendaRecord(s.meetingRecordId);
          setContext({clubNumber:club.number||'',agendaRecordId:rec?.id||'',posterMeetingId:s.meetingRecordId||'',meetingDate:s.date||rec?.meetingDate||''},'poster');
        }else if(club)setContext({clubNumber:club.number||'',agendaRecordId:'',posterMeetingId:'',meetingDate:''},'poster');
      }
      refreshLinkUI();return result;
    };
  }
  const basePosterMeeting=window.posterGeneratorMeetingChanged;
  if(typeof basePosterMeeting==='function'){
    window.posterGeneratorMeetingChanged=function(value){
      const result=basePosterMeeting.apply(this,arguments);
      if(!syncing){
        const s=posterState(),club=clubById(s.clubId),rec=agendaRecord(value);
        if(club)setContext({clubNumber:club.number||'',agendaRecordId:rec?.id||'',posterMeetingId:value||'',meetingDate:s.date||rec?.meetingDate||''},'poster');
      }
      refreshLinkUI();return result;
    };
  }

  const basePosterRender=window.renderPosterGenerator;
  if(typeof basePosterRender==='function'){
    window.renderPosterGenerator=function(){
      const result=basePosterRender.apply(this,arguments);
      const resume=$('hdgResumePoster');
      if(resume)resume.hidden=!db.ui?.memberPosterDraft?.clubId||!!posterState().clubId;
      refreshLinkUI();
      return result;
    };
  }

  window.resumeMemberPosterDraft=function(){
    const saved=db.ui?.memberPosterDraft;
    if(!saved||!clubById(saved.clubId))return;
    db.ui.clubPosterGenerator=structuredClone(saved);
    persist();
    window.renderPosterGenerator(true);
  };
  window.openCurrentMeetingPosterV725=function(){
    const record=agendaCurrentExact();
    if(!record?.clubNumber)return;
    adoptAgendaInPoster(record);
    showCommunityPanel('poster');
  };
  window.openPosterMeetingInAgenda=function(){
    const s=posterState(),club=clubById(s.clubId);
    if(!club||!s.meetingRecordId||!meetingClubAllowedV725(club.number))return;
    let record=agendaRecord(s.meetingRecordId);
    const open=()=>{
      if(!record&&s.meetingRecordId.startsWith('schedule:')){
        record=agendaCreateDraftForClub(club);
        saveData();
      }
      if(record&&selectCommunityAgendaMeeting(record.id))showCommunityPanel('agenda');
    };
    if(record?.id!==agendaCurrentExact()?.id&&window.hdgV725?.confirmTimer(open))return;
    open();
  };

  // Bootstrap from whichever tool already has an explicit meeting selected.
  setTimeout(()=>{
    const existing=ctx();
    if(!existing.clubNumber){
      const a=agendaCurrentExact();
      if(a)setContext({clubNumber:a.clubNumber||'',agendaRecordId:a.id||'',posterMeetingId:a.id||'',meetingDate:a.meetingDate||''},'agenda');
      else{const s=posterState(),club=clubById(s.clubId);if(club&&s.meetingRecordId)setContext({clubNumber:club.number||'',agendaRecordId:agendaRecord(s.meetingRecordId)?.id||'',posterMeetingId:s.meetingRecordId||'',meetingDate:s.date||''},'poster');}
    }
    refreshLinkUI();
  },0);
})();

/* ===== script v393-transparent-poster-logo-migration ===== */
(function(){
  const APPROVED=['toastmastersPosterGlobe','toastmastersPosterWordmarkColor','toastmastersPosterWordmarkReverse'];
  function migrate(){
    if(typeof db==='undefined'||!db||typeof CANONICAL_BRAND_ASSETS==='undefined')return;
    db.database=db.database||{};db.database.assets=db.database.assets||{};
    db.ui=db.ui||{};
    // Leave registered official assets in the central database for full backup and import.
    for(const id of APPROVED){
      if(!db.database.assets[id]?.dataUri) db.database.assets[id]={...CANONICAL_BRAND_ASSETS[id]};
    }
    const s=db.ui.clubPosterGenerator;
    if(s && !APPROVED.includes(String(s.logo||'')))s.logo='toastmastersPosterGlobe';
    const picker=document.getElementById('clubPosterLogo');
    if(picker){
      [...picker.options].forEach(option=>{if(!APPROVED.includes(option.value))option.remove()});
      if(s?.logo && picker.value!==s.logo)picker.value=s.logo;
    }
    try{window.renderPosterGenerator?.(true)}catch(e){console.warn('Poster logo migration',e)}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',migrate,{once:true});
  else migrate();
})();

/* ===== script v393-club-poster-quick-setup-script ===== */
(function(){
  function posterStateV393(){
    if(typeof db==='undefined'||!db)return null;
    db.ui=db.ui||{};db.ui.clubPosterGenerator=db.ui.clubPosterGenerator||{ratio:'4:5'};
    return db.ui.clubPosterGenerator;
  }
  function syncStylesV393(){
    const s=posterStateV393();
    document.querySelectorAll('#clubPosterQuickStylesV393 button[data-family]').forEach(btn=>{
      const active=!!s&&btn.dataset.family===s.family;
      btn.classList.toggle('active',active);btn.setAttribute('aria-pressed',String(active));
    });
  }
  function mountBackgroundV393(){
    const mount=document.getElementById('posterQuickPhotoMountV393');
    const card=document.querySelector('#communityPanelPoster .poster-background-card-v365');
    if(mount&&card&&card.parentElement!==mount)mount.appendChild(card);
  }
  window.posterSelectStyleV393=function(family){
    if(!['hero','structured','editorial','community','speaker','branded'].includes(family))return;
    const s=posterStateV393();if(s){s.family=family;s.preset='';}
    if(typeof window.posterGeneratorFamilyChanged==='function')window.posterGeneratorFamilyChanged(family);
    syncStylesV393();
  };
  const oldRender=window.renderPosterGenerator;
  if(typeof oldRender==='function'){
    window.renderPosterGenerator=function(){
      const out=oldRender.apply(this,arguments);
      mountBackgroundV393();syncStylesV393();
      return out;
    };
  }
  function initialize(){mountBackgroundV393();syncStylesV393()}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize,{once:true});
  else initialize();
})();

/* ===== script v394-capture-actual-poster-preview ===== */
(function(){
  'use strict';
  const ns='http://www.w3.org/2000/svg';
  const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  const number=(value,fallback)=>{const n=parseFloat(value);return Number.isFinite(n)?n:fallback};
  function inlineFontStyle(source,context){
    const c=getComputedStyle(source);
    const size=number(c.fontSize,number(source.getAttribute('font-size'),20));
    const family='AgendaMontserratV415';
    const weight=c.fontWeight||source.getAttribute('font-weight')||'400';
    const style=c.fontStyle&&c.fontStyle!=='normal'?c.fontStyle+' ':'';
    context.font=`${style}${weight} ${size}px "${family}"`;
    context.fillStyle=c.fill&&c.fill!=='none'?c.fill:(source.getAttribute('fill')||'#17375A');
    context.textBaseline='alphabetic';context.textAlign='left';
    context.globalAlpha=number(c.opacity,1)*number(c.fillOpacity,1);
    if('fontKerning' in context)context.fontKerning='normal';
    const letterSpacing=c.letterSpacing==='normal'?0:number(c.letterSpacing,0);
    if('letterSpacing' in context)context.letterSpacing=letterSpacing+'px';
    return {size,letterSpacing};
  }
  function rasterizeSvgText(original,clone){
    const text=original.textContent||'';
    if(!text.trim())return false;
    let bbox;
    try{bbox=original.getBBox();}catch(_){return false;}
    if(!Number.isFinite(bbox.x+bbox.y+bbox.width+bbox.height)||bbox.width<.2||bbox.height<.2)return false;
    const fs=number(getComputedStyle(original).fontSize,24);
    const pad=Math.max(4,Math.min(24,Math.ceil(fs*.45)));
    const left=bbox.x-pad,top=bbox.y-pad;
    const width=Math.max(1,bbox.width+2*pad),height=Math.max(1,bbox.height+2*pad);
    const scale=2;
    const canvas=document.createElement('canvas');canvas.width=Math.ceil(width*scale);canvas.height=Math.ceil(height*scale);
    const context=canvas.getContext('2d',{alpha:true});if(!context)return false;
    context.scale(scale,scale);
    context.translate(-left,-top);
    const spans=Array.from(original.querySelectorAll('tspan'));
    const segments=spans.length?spans:[original];
    let rendered=0;
    for(const part of segments){
      const str=part===original?text:(part.textContent||'');
      if(!str.trim())continue;
      context.save();
      const {letterSpacing}=inlineFontStyle(part,context);
      let p;
      try{p=part.getStartPositionOfChar(0);}catch(_){p={x:number(part.getAttribute('x'),number(original.getAttribute('x'),0)),y:number(part.getAttribute('y'),number(original.getAttribute('y'),0))};}
      // The first-glyph position is already corrected for text-anchor by the browser.
      // A single fillText preserves kerning; browser-calculated glyph positions cover custom tracking.
      if(letterSpacing&&!('letterSpacing' in context) && part.getNumberOfChars && part.getNumberOfChars()===str.length){
        for(let i=0;i<str.length;i++){
          try{const cp=part.getStartPositionOfChar(i);context.fillText(str[i],cp.x,cp.y);}catch(_){context.fillText(str[i],p.x+i*fs*.55,p.y);}
        }
      }else{
        context.fillText(str,p.x,p.y);
      }
      rendered++;context.restore();
    }
    if(!rendered)return false;
    try{
      const image=document.createElementNS(ns,'image');
      image.setAttribute('x',left);image.setAttribute('y',top);
      image.setAttribute('width',width);image.setAttribute('height',height);
      image.setAttribute('preserveAspectRatio','none');
      image.setAttribute('href',canvas.toDataURL('image/png'));
      image.setAttribute('aria-hidden','true');
      clone.replaceWith(image);return true;
    }catch(err){console.warn('Poster text capture',err);return false;}
  }
  function blobFromSvg(svgText,width,height){
    return new Promise((resolve,reject)=>{
      const source=new Blob([svgText],{type:'image/svg+xml;charset=utf-8'});
      const url=URL.createObjectURL(source),image=new Image();
      image.onload=()=>{
        URL.revokeObjectURL(url);
        try{
          const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
          const context=canvas.getContext('2d');
          if(!context)throw new Error('Canvas not available');
          context.drawImage(image,0,0,width,height);
          canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Could not capture the poster.')),'image/png',1);
        }catch(e){reject(e);}
      };
      image.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('Could not capture poster artwork.'));};
      image.src=url;
    });
  }
  async function captureCurrentPoster(){
    let svg=document.querySelector('#clubPosterPreview svg');
    if(!svg)throw new Error('Choose a club so the live poster preview appears first.');
    await window.requireMontserratExportV455(['400','500','600','700','800']);
    await nextFrame();
    svg=document.querySelector('#clubPosterPreview svg');
    if(!svg)throw new Error('Poster preview disappeared. Please refresh it.');
    const copy=svg.cloneNode(true);
    copy.setAttribute('xmlns',ns);
    const originals=Array.from(svg.querySelectorAll('text'));
    const clones=Array.from(copy.querySelectorAll('text'));
    let captured=0;
    for(let i=0;i<originals.length;i++)if(rasterizeSvgText(originals[i],clones[i]))captured++;
    if(captured<originals.filter(el=>String(el.textContent||'').trim()&&el.getClientRects().length).length)throw new Error('Some poster text could not be captured in Montserrat; export stopped.');
    const view=svg.viewBox?.baseVal;
    const w=Math.round(view?.width||number(svg.getAttribute('width'),1080));
    const h=Math.round(view?.height||number(svg.getAttribute('height'),1350));
    const plainMarkup=new XMLSerializer().serializeToString(copy);
    // Convert any text not captured from the live preview to Montserrat outlines.
    // Never let the browser pick a substitute font for remaining SVG text.
    const markup=typeof igMontserratOutlineSvgV432==='function'
      ? igMontserratOutlineSvgV432(plainMarkup) : plainMarkup;
    if(/<text(?:\s|>)/i.test(markup))
      throw new Error('Some SVG text could not be converted to Montserrat; export stopped.');
    const blob=await blobFromSvg(markup,w,h);
    const title=(svg.getAttribute('aria-label')||'club-poster').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'').slice(0,64)||'club-poster';
    if(typeof downloadBlob!=='function')throw new Error('Download support is not available.');
    downloadBlob(title+'-preview.png',blob,'image/png');
    return {captured,total:originals.length,width:w,height:h};
  }
  window.exportClubPosterPng=async function(){
    const button=document.querySelector('button[onclick="exportClubPosterPng()"]');
    if(button?.disabled)return;
    try{
      button&&(button.disabled=true);
      const result=await captureCurrentPoster();
      console.info('Poster screenshot-style capture',result);
    }catch(err){console.warn('Poster PNG capture',err);alert('Could not download the poster preview: '+(err?.message||err));}
    finally{if(button)button.disabled=false;}
  };
  window.captureClubPosterPreviewPng=window.exportClubPosterPng;
})();

/* ===== script v395-poster-vector-logo-and-compact-interaction ===== */
(function(){
  'use strict';
  const SVG_NS='http://www.w3.org/2000/svg';
  let globeTemplate=null;
  function vectorGlobeTemplate(){
    if(globeTemplate)return globeTemplate;
    try{
      // The supplied official globe SVG keeps its actual paths and lettering at export size.
      const uri=window.AGENDA_OFFICIAL_GLOBE_SVG_V372;
      if(!uri||!uri.includes(','))return null;
      const raw=atob(uri.split(',')[1]);
      const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
      const source=new TextDecoder('utf-8').decode(bytes);
      const doc=new DOMParser().parseFromString(source,'image/svg+xml');
      if(doc.querySelector('parsererror')||doc.documentElement.localName!=='svg')return null;
      globeTemplate=doc.documentElement;
      return globeTemplate;
    }catch(err){console.warn('Poster globe vector source',err);return null;}
  }
  function useVectorGlobe(){
    const root=document.querySelector('#clubPosterPreview svg');
    if(!root)return;
    try{
      const state=typeof db!=='undefined'&&db?.ui?.clubPosterGenerator;
      if(state?.logo!=='toastmastersPosterGlobe')return;
      const template=vectorGlobeTemplate();if(!template)return;
      const asset=typeof centralBrandAssetUrl==='function'?centralBrandAssetUrl('toastmastersPosterGlobe'):'';
      for(const image of Array.from(root.querySelectorAll('image'))){
        const href=image.getAttribute('href')||image.getAttributeNS('http://www.w3.org/1999/xlink','href')||'';
        const x=parseFloat(image.getAttribute('x')||'0');
        const y=parseFloat(image.getAttribute('y')||'0');
        const width=parseFloat(image.getAttribute('width')||'0');
        const nearHeader=x>=40&&y<175&&width>0&&width<500;
        if(!nearHeader||!(href===asset||href===window.AGENDA_OFFICIAL_GLOBE_PNG_V373))continue;
        const nested=document.importNode(template,true);
        nested.removeAttribute('id');nested.removeAttribute('data-name');
        ['x','y','width','height','preserveAspectRatio'].forEach(attr=>{
          const val=image.getAttribute(attr);
          if(val!==null)nested.setAttribute(attr,val);
        });
        nested.setAttribute('class','poster-globe-vector-v395');
        nested.setAttribute('aria-label','Official Toastmasters globe');
        nested.setAttribute('role','img');
        nested.style.imageRendering='auto';
        image.replaceWith(nested);
      }
    }catch(err){console.warn('Poster vector logo',err);}
  }
  function setAccordionBehavior(){
    const hub=document.querySelector('#communityPanelPoster .poster-control-hub-v395');
    if(!hub||hub.dataset.accordionReadyV395)return;
    hub.dataset.accordionReadyV395='1';
    hub.querySelectorAll('details.poster-tool-section-v395').forEach(details=>{
      details.addEventListener('toggle',()=>{
        if(!details.open)return;
        hub.querySelectorAll('details.poster-tool-section-v395').forEach(other=>{
          if(other!==details&&other.open)other.open=false;
        });
      });
    });
  }
  const previousRender=window.renderPosterGenerator;
  if(typeof previousRender==='function'){
    window.renderPosterGenerator=function(){
      const result=previousRender.apply(this,arguments);
      useVectorGlobe();
      return result;
    };
  }
  function init(){setAccordionBehavior();useVectorGlobe();}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();

/* ===== script v483-poster-engine ===== */
/* v483 Poster Generator: six layouts modelled on real Division G club posters.
   Keeps the existing form, auto-fill and saved state (db.ui.clubPosterGenerator); replaces drawing + export. */
(function(){
 const W=1080,H=1350;
 const LAYOUTS=[ /* v652: grouped: all divisions first, then each club's designs together (clubs A-Z) */
  ['split','Split editorial','Text left, picture right','All divisions'],
  ['field','Bold colour field','Solid colour, giant theme','All divisions'],
  ['fullbleed','Full-bleed photo','Photo background, info card','All divisions'],
  ['datehero','Date first','Giant date column, theme right','All divisions'],
  ['halves','Half & half','Photo half, colour half','All divisions'],
  ['minimal','Minimal illustration','Light, airy, centred art','Bali Speakers Club'],
  ['phototop','Photo + info panel','Photo on top, big date below','Bali TM in Canggu'],
  ['typo','Big typography','Giant stacked words, person below','Bali TM · Power of Silence'],
  ['banner','Headline banner','Edge-to-edge title, info strip','Bali TM · Retro Vibe'],
  ['pill','Pill title','Rounded title, centred art, info bars','Denpasar Bahasa'],
  ['mbtc','Magical-Bali signature','Sun and wave, gold theme, photo right, info panel','Magical-Bali'],
  ['question','Big question','Hook question as the headline','Magical-Bali · jokes'],
  ['event','STC 2026','Centred theme, host portrait (Event card)','Surabaya · Saturnet'],
  ['stc2025','STC 2025','Left-aligned title, round picture, host portrait, info panel and social footer','Surabaya 2025']
 ];
 const PALETTES=[['loyal','Loyal Blue','#004165'],['maroon','True Maroon','#772432'],['gold','Light gold','#F2DF74'],['orange','Orange','#C9532F'],['navy','Navy','#1B2F6B'],['silver','Silver','#A9B2B1'],['black','Black','#111111'],['club','Club colours','']];
 /* v650: colours offered to a club. Division G: Orange and Club colours; other divisions: Light gold, no club colour */
 const PAL_GRAD={gold:['#E8CF60','#FAF3D0'],silver:['#A9B2B1','#F5F5F5']};
 const palsFor=club=>{const nonG=posterNonGV646(club);return PALETTES.filter(p=>nonG?(p[0]!=='club'&&p[0]!=='orange'):p[0]!=='gold');};
 const st=()=>{db.ui=db.ui||{};db.ui.clubPosterGenerator=db.ui.clubPosterGenerator||{ratio:'4:5'};return db.ui.clubPosterGenerator;};
 const esc=v=>String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 const clubOf=s=>{const id=String(s.clubId||'');return (db.clubs||[]).find(c=>c.id===id||('c'+c.number)===id||c.number===id.replace(/^c/,''))||null;};
 /* ---------- text measuring + fitting (Montserrat metrics already embedded in the app) ---------- */
 const G=()=>typeof IG_MONTSERRAT_GLYPHS_V432!=='undefined'?IG_MONTSERRAT_GLYPHS_V432:null;
 const gw=w=>w>=750?'800':w>=650?'700':w>=550?'600':'400';
 /* v499: tighter tracking, strongest on headlines; measure() includes it so wrapping and fitting stay exact */
 const TR=sz=>sz>=60?-0.035:sz>=34?-0.025:sz>=20?-0.015:-0.005;
 function measure(t,size,weight){const g=G();const tbl=g&&(g[gw(weight)]||g['700']);const ch=Array.from(String(t));return ch.reduce((a,c)=>a+(tbl?((tbl[c]||tbl['?']||[600])[0]):600),0)*size/1000+Math.max(0,ch.length-1)*TR(size)*size;}
 function wrap(t,size,weight,maxW){const words=String(t||'').trim().split(/\s+/).filter(Boolean),lines=[];let line='';words.forEach(w=>{const tryL=line?line+' '+w:w;if(line&&measure(tryL,size,weight)>maxW){lines.push(line);line=w;}else line=tryL;});if(line)lines.push(line);return lines;}
 function fit(t,maxW,size,minSize,maxLines,weight){let s=size;for(;s>=minSize;s-=2){const l=wrap(t,s,weight,maxW);if(l.length<=maxLines&&l.every(x=>measure(x,s,weight)<=maxW))return {lines:l,size:s};}return {lines:wrap(t,minSize,weight,maxW).slice(0,maxLines),size:minSize};}
 function T(lines,x,y,size,weight,fill,anchor,lh){lh=lh||1.12;return (Array.isArray(lines)?lines:[lines]).map((l,i)=>`<text x="${x}" y="${Math.round(y+i*size*lh)}" font-family="Montserrat" font-size="${size}" font-weight="${weight}" letter-spacing="${(TR(size)*size).toFixed(2)}" fill="${fill}"${anchor&&anchor!=='start'?` text-anchor="${anchor}"`:''}>${esc(l)}</text>`).join('');}
 function block(t,x,y,maxW,size,minSize,maxLines,weight,fill,anchor,lh){const f=fit(t,maxW,size,minSize,maxLines,weight);return {svg:T(f.lines,x,y,f.size,weight,fill,anchor,lh),h:f.lines.length*f.size*(lh||1.12),size:f.size,lines:f.lines.length};}
 /* ---------- data ---------- */
 const MON=['January','February','March','April','May','June','July','August','September','October','November','December'],DAY=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
 function t12(v){const m=String(v||'').match(/^(\d{1,2}):(\d{2})/);if(!m)return String(v||'');let h=+m[1];const ap=h>=12?'PM':'AM';h=h%12||12;return `${h}:${m[2]} ${ap}`;}
 /* v487: address detail shown under the venue; fee composed from member / guest amounts */
 function addrOf(s){const v=String(s.venue||'').trim(),n=String(s.locationNote||'').trim();if(!n)return '';let a=n;if(v&&a.toLowerCase().startsWith(v.toLowerCase()))a=a.slice(v.length);a=a.replace(/^[\s·,\-–|]+/,'').replace(/,?\s*Indonesia\s*$/i,'').trim();return a.toLowerCase()===v.toLowerCase()?'':a;}
 function money(v){v=String(v||'').trim();if(!v)return '';if(/^(0|free|gratis|gratis!?)$/i.test(v))return 'free';
  /* v596: fee currency. Ringgit keeps decimals and is never shortened to K; rupiah is unchanged */
  if(st().feeCurrency==='MYR'||st().feeCurrency==='USD'){/* v597: dollars format like ringgit */const pre=st().feeCurrency==='USD'?'$':'RM ';if(/^\d{1,3}(,?\d{3})*(\.\d{1,2})?$/.test(v)){const n=+v.replace(/,/g,'');return pre+n.toLocaleString('en-US',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2});}return v;}
  if(/^\d{1,3}([.,]?\d{3})*$/.test(v)){const n=+v.replace(/[.,]/g,'');return 'IDR '+(n%1000===0&&n>=1000?(n/1000)+'K':n.toLocaleString('id-ID'));}return v;}
 function feeDetails(s,fmt){
  const m=money(s.feeMember),g=money(s.feeGuest),feeNote=String(s.fee||'').trim();
  let feePrices=[];
  if(m&&g)feePrices=m==='free'&&g==='free'?['Free for everyone']:[`Members ${m}`,`Guests ${g}`];
  else if(g)feePrices=[g==='free'?'Free for guests':`Guests ${g}`];
  else if(m)feePrices=[m==='free'?'Free for members':`Members ${m}`];
  else if(!feeNote){
   const f=(String(fmt||'')+' '+String(s.venue||'')).toLowerCase();
   if(/online|zoom|google meet|virtual/.test(f)&&!/hybrid/.test(f))feePrices=['Free'];
  }
  return {feePrices,feeNote,fee:[...feePrices,feeNote].filter(Boolean).join(' · ')};
 }
 /* v653: keep the full fee and note in the split, field and date-first layouts. */
 function fitFee(D,width,size,maxLines,weight){
  const prices=maxLines===2?[D.feePrices.join(' · ')].filter(Boolean):D.feePrices;
  for(;size>=1;size--){
   const lines=[...prices,...wrap(D.feeNote,size,weight,width)];
   if(lines.length<=maxLines&&lines.every(line=>measure(line,size,weight)<=width))return {lines,size};
  }
  // Keep all the text even when a single word is wider than the box.
  const lines=[...prices,D.feeNote].filter(Boolean);
  const untrackedWidths=lines.map(line=>measure(line,1,weight)+Math.max(0,Array.from(line).length-1)*0.005);
  return {lines,size:Math.min(1,width/Math.max(...untrackedWidths))};
 }
 function drawFee(f,x,top,weight,fill,anchor,height){
  const lineHeight=1.15;
  const padding=height?(height-f.lines.length*f.size*lineHeight)/2:0;
  return T(f.lines,x,top+padding+f.size*0.9,f.size,weight,fill,anchor,lineHeight);
 }
 /* v505: a roster line like "DTM Kiran from Tung Chung Toastmasters Club (20-30 mins)" becomes
    name "DTM Kiran", from "Tung Chung Toastmasters Club", time "20-30 mins" */
 function splitPerson(raw){let t=String(raw||'').replace(/\s+/g,' ').trim(),time='',from='';
  t=t.replace(/\s*[\(\[]([^\)\]]*\d[^\)\]]*\b(?:min|mins|minutes|menit|hr|hrs|hour|hours)\b[^\)\]]*)[\)\]]\s*/i,(m,a)=>{time=a.trim();return ' ';}).replace(/\s*[-–—,]\s*\d+\s*(?:-|–|to)?\s*\d*\s*(?:min|mins|minutes)\b.*$/i,m=>{time=time||m.replace(/^[\s\-–—,]+/,'');return '';}).trim();
  let m=t.match(/^(.+?)\s+(?:from|dari|of)\s+(.+)$/i);if(m){t=m[1].trim();from=m[2].trim();}
  else if((m=t.match(/^(.+?)\s*[\(\[]([^\)\]]+)[\)\]]\s*$/))&&/club|toastmasters|district|tmc|area/i.test(m[2])){t=m[1].trim();from=m[2].trim();}
  else if((m=t.match(/^([^,]+),\s*(.+)$/))&&/club|toastmasters|district|tmc/i.test(m[2])){t=m[1].trim();from=m[2].trim();}
  return {name:t,from,time};}
 window.posterSplitPersonV505=splitPerson;
 function data(){
  const s=st(),club=clubOf(s)||{};const d=s.date?new Date(s.date+'T12:00:00'):null;
  const fmt=String(s.formatLabel||'').trim();
  /* v485: the Title field wins; the hidden full Agenda theme is only a fallback. "Theme: subtitle" is split at the first colon. */
  const low=v=>String(v||'').trim().toLowerCase(),splitC=v=>{const m=String(v||'').match(/^(.{2,}?)\s*[:：]\s+(.+)$/)||String(v||'').match(/^(.{2,}?)\s*[:：]\s*(.+)$/);return m?[m[1].trim(),m[2].trim()]:[String(v||'').trim(),''];};
  let theme=String(s.title||'').trim(),hook=String(s.subtitle||'').trim();
  if(!theme||/^regular meeting$/i.test(theme)){const t=String(s.theme||'').trim();if(t)theme=t;}
  if(hook&&theme.toLowerCase().endsWith(hook.toLowerCase())&&theme.length>hook.length)theme=theme.slice(0,theme.length-hook.length).replace(/[\s:：\-–—|]+$/,'');
  if(/[:：]/.test(theme)){const [a,b]=splitC(theme);theme=a;if(!hook)hook=b;}
  if(hook&&[low(fmt),'regular meeting',low(theme),low(s.formatLabel)].includes(low(hook)))hook='';
  if(!s.verifiedMeetingDraftV725)theme=theme||'Regular Meeting';
  const KIND={'open-house':'Open House','special':'Special Event','membership':'Join Us','networking':'Networking Event','speaker':'Featured Session'};const event=KIND[s.kind]||'';
  let brand={};try{brand=clubPosterBrand(club)||{};}catch(e){}
  const hex=v=>/^[0-9a-f]{6}$/i.test(String(v||''))?'#'+v:null;
  const lum=h=>{const n=parseInt(h.slice(1),16);return (0.299*(n>>16)+0.587*(n>>8&255)+0.114*(n&255))/255;};
  let cs=[hex(brand.fill),hex(brand.ink),hex(brand.accent)].filter(Boolean);
  let primary=cs.filter(c=>lum(c)<0.6).sort((a,b)=>lum(a)-lum(b))[0]||'#1E3F8A';if(/^bali toastmasters/i.test(club.name||''))primary='#063BB2';/* v504: BTC logo blue */if(posterNonGV646(club)&&!palsFor(club).some(p=>p[0]===s.v484Palette&&p[2]))primary='#004165';/* v646: no club colour outside Division G */if(s.v484Palette==='white')s.v484Palette='silver';const pal=palsFor(club).find(p=>p[0]===s.v484Palette);if(pal&&pal[2])primary=pal[2];
  const time=s.time?(s.endTime?`${t12(s.time).replace(/ (AM|PM)$/,s.endTime&&t12(s.endTime).slice(-2)===t12(s.time).slice(-2)?'':' $1')} – ${t12(s.endTime)}`:`${t12(s.time)}`):'';
  return {s,club,theme,hook,fmt,event,wod:String(s.wordOfDay||'').trim(),pron:String(s.pronunciation||'').trim(),def:String(s.definition||'').trim(),
   dateLong:d?`${DAY[d.getDay()]}, ${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`:'',dateShort:d?`${DAY[d.getDay()].slice(0,3)}, ${d.getDate()} ${MON[d.getMonth()].slice(0,3)} ${d.getFullYear()}`:'',
   day:d?String(d.getDate()):'',month:d?MON[d.getMonth()]:'',year:d?String(d.getFullYear()):'',weekday:d?DAY[d.getDay()]:'',time,
   venue:String(s.venue||'').trim(),venueNote:addrOf(s),addr:addrOf(s),...feeDetails(s,fmt),dress:String(s.dressCode||'').trim(),
   person:splitPerson(s.speakerName).name,personFrom:splitPerson(s.speakerName).from,personRole:String(s.speakerRole||'').trim(),personEdu:/educat/i.test(String(s.speakerRole||'')),photo:s.backgroundImage||'',personPhoto:s.personPhoto||'',
   contact:/^club\s*#/i.test(String(s.contactValue||'').trim())?'':[s.contactName&&s.contactName!=='Contact'?s.contactName:'',s.contactValue].filter(Boolean).join(' '),ig:String(s.instagram||'').trim(),url:String(s.registerUrl||'').trim(),cta:(()=>{let c=String(s.cta||'').trim()||'Guests welcome · Register now';if(!String(s.registerUrl||'').trim())c=c.replace(/\s*·?\s*register( now| here)?\s*$/i,'')||'Guests welcome';if(!String(s.registerUrl||'').trim()&&/^guests welcome$/i.test(c))c='Guests welcome · Just come along';return c;})(),
   meetingNo:String(s.meetingNumber||'').trim(),clubName:(typeof window.posterSeriesNameV500==='function'&&window.posterSeriesNameV500(s,club))||s.clubDisplayNameV725||club.name||'Toastmasters Club',clubNo:hdgClubNo(club.number),area:club.area||'',primary,ti:(typeof agendaToastmastersLogoUrl==='function'?agendaToastmastersLogoUrl():''),logo:(()=>{const k=s.tmLogo||'globe',set=(window.TM_LOGOS_V494||{})[k];if(k==='globe'||!set)return {kind:'globe'};const t=s.tmLogoTone&&s.tmLogoTone!=='auto'?s.tmLogoTone:(((s._tmToneCache||{})[toneKey(s,current())])||s._tmToneAuto||'color');return {kind:k,href:set[t]||set.color,r:set.r,tone:t};})(),
   bscLogo:/bali speakers/i.test(club.name||'')?(window.BSC_LOGO_WHITE_V480||''):'',
   ...(()=>{/* v498: club logo + tagline saved per club (db.ui.clubBrandV498); BSC keeps its built-in logo and tagline as defaults */
    const BR=((db.ui||{}).clubBrandV498||{}),b=BR[club.id]||{},bsc=/bali speakers/i.test(club.name||''),btc=/^bali toastmasters/i.test(club.name||''),stc=/^surabaya toastmasters/i.test(club.name||'');
    const defTag=bsc?'level up your career through communication & public speaking':btc?'Brave To Change':/^magical/i.test(club.name||'')?'Where Magic Happens':'';
    /* v501: built-in STC logo; a meeting series (sister branch) can have its own logo + tagline under "clubId#seriesKey" (SATURNET for STC networking) */
    const defLogo=bsc?(window.BSC_LOGO_WHITE_V480||''):stc?(window.STC_LOGO_V501||''):btc?(window.BTC_LOGO_WHITE_V504||''):'';
    const sk=(typeof window.posterSeriesActiveV501==='function'&&window.posterSeriesActiveV501(club))||'',sb=sk?(BR[club.id+'#'+sk]||{}):{};
    const sDef=sk&&stc&&/network/.test(sk)?(window.SATURNET_LOGO_V501||''):'';
    return {clubLogo:b.logo||defLogo,clubLogoTint:b.logo?!!b.tint:(bsc||btc),clubLogoLine:b.logo?'':(btc&&!sk?(window.BTC_LOGO_LINE_V504||''):''),seriesKey:sk,seriesLogo:sb.logo||sDef,tagline:(sb.tagline!=null&&String(sb.tagline).trim()?String(sb.tagline):(b.tagline!=null?String(b.tagline):defTag)).trim()};})()};
 }
 /* ---------- drawing helpers ---------- */
 let uid=0;
 function img(href,x,y,w,h,shape,extra){if(!href)return '';const id='c'+(++uid);const clip=shape==='circle'?`<circle cx="${x+w/2}" cy="${y+h/2}" r="${Math.min(w,h)/2}"/>`:`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${shape==='round'?28:0}"/>`;
  /* v618: zoom (100–300%) and position of the theme picture inside its frame */
  let ix=x,iy=y,iw=w,ih=h,par='xMidYMid slice';const S=st();
  if(S&&href===S.backgroundImage&&(+S.photoZoomV618!==1||S.photoPanXV618||S.photoPanYV618)){
   const d=photoDimsV618(href);
   if(d){ /* 100% = the picture just covers its frame; below that it shrinks until the whole picture shows and beyond */
    const z=Math.max(.5,Math.min(3,+S.photoZoomV618||1)),px=Math.max(-1,Math.min(1,(+S.photoPanXV618||0)/100)),py=Math.max(-1,Math.min(1,(+S.photoPanYV618||0)/100));
    const cover=Math.max(w/d[0],h/d[1]);iw=d[0]*cover*z;ih=d[1]*cover*z;
    ix=x+(w-iw)/2-px*Math.abs(iw-w)/2;iy=y+(h-ih)/2-py*Math.abs(ih-h)/2;par='none';}}
  return `<clipPath id="${id}">${clip}</clipPath><image href="${href}" x="${ix}" y="${iy}" width="${iw}" height="${ih}" preserveAspectRatio="${par}" clip-path="url(#${id})" ${extra||''}/>`;}
 /* v619: natural size of the theme picture, read once (the poster redraws when it arrives) */
 const PHOTO_DIMS_V618=new Map();
 function photoDimsV618(href){if(PHOTO_DIMS_V618.has(href))return PHOTO_DIMS_V618.get(href);PHOTO_DIMS_V618.set(href,null);const im=new Image();im.onload=()=>{if(im.naturalWidth&&im.naturalHeight){PHOTO_DIMS_V618.set(href,[im.naturalWidth,im.naturalHeight]);try{posterRenderV483();}catch(_){}}};im.src=href;return null;}
 window.posterPhotoDimsV619=photoDimsV618;
 function art(x,y,w,h,col,shape,label){const id='g'+(++uid);const clip=shape==='circle'?`<circle cx="${x+w/2}" cy="${y+h/2}" r="${Math.min(w,h)/2}"/>`:`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${shape==='round'?28:0}"/>`;
  return `<clipPath id="${id}">${clip}</clipPath><g clip-path="url(#${id})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${col}"/><circle cx="${x+w*0.78}" cy="${y+h*0.22}" r="${w*0.42}" fill="#ffffff" opacity="0.10"/><circle cx="${x+w*0.15}" cy="${y+h*0.9}" r="${w*0.55}" fill="#000000" opacity="0.12"/>${label?T(label,x+w/2,y+h/2+8,22,600,'rgba(255,255,255,.55)','middle'):''}</g>`;}
 /* v654: QRCode.js is bundled so the first poster can render in QR mode offline. */
 const linkMode=()=>st().regStyle==='link';
 let lastQrUrl='',lastQrMatrix=null;
 function registrationQrMatrix(text){
  const url=new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(text)?text:'https://'+text);
  if(url.protocol!=='http:'&&url.protocol!=='https:')throw new Error('Registration must be a web address.');
  if(url.href!==lastQrUrl){
   const qr=new QRCode(document.createElement('div'),{text:url.href,width:64,height:64,correctLevel:QRCode.CorrectLevel.M});
   lastQrMatrix=qr._oQRCode;
   lastQrUrl=url.href;
  }
  return lastQrMatrix;
 }
 const RL=k=>(linkMode()?{u:'REGISTER HERE',l:'register here',t:'Register here'}:{u:'SCAN TO REGISTER',l:'scan to register',t:'Scan to register'})[k];
 function qrLink(text,x,y,size,dark,light){const u=String(text||'').replace(/^https?:\/\//,'').replace(/^www\./,'').replace(/\/$/,'');const w=size-24,cx=x+size/2;
  const parts=u.match(/[^\/?&=]+[\/?&=]?|[\/?&=]/g)||[u];let fs=Math.round(size*0.17),lines=[];
  for(;fs>=12;fs--){lines=[];let cur='';for(const p of parts){if(cur&&measure(cur+p,fs,800)>w){lines.push(cur);cur=p;}else cur+=p;}if(cur)lines.push(cur);if(lines.length<=3&&lines.every(l=>measure(l,fs,800)<=w))break;}
  const lh=fs*1.15,bh=Math.round(lines.length*lh+fs*1.2);qrLink.h=bh;
  return `<rect x="${x}" y="${y}" width="${size}" height="${bh}" rx="12" fill="${light||'#fff'}"/>`+T(lines,cx,y+fs*0.6+fs*0.85,fs,800,dark||'#000','middle',1.15);}
 function qr(text,x,y,size,dark,light){
  if(!text)return '';
  if(linkMode())return qrLink(text,x,y,size,dark,light);
  try{
   const matrix=registrationQrMatrix(text),count=matrix.getModuleCount(),margin=4;
   let path='';
   for(let row=0;row<count;row++){
    for(let column=0;column<count;){
     if(!matrix.isDark(row,column)){column++;continue;}
     const start=column++;
     while(column<count&&matrix.isDark(row,column))column++;
     path+=`M${start} ${row}h${column-start}v1H${start}z`;
    }
   }
   return `<svg data-poster-qr="true" x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${-margin} ${-margin} ${count+2*margin} ${count+2*margin}" shape-rendering="crispEdges"><rect x="${-margin}" y="${-margin}" width="${count+2*margin}" height="${count+2*margin}" fill="${light||'#fff'}"/><path d="${path}" fill="${dark||'#000'}"/></svg>`;
  }catch(_){return qrLink(text,x,y,size,dark,light);}
 }
 function VA(D,x,y,w,size,weight,fill,anchor,prefix,maxL){if(!D.venue&&!D.addr)return {svg:'',h:0};const v=D.venue?block((prefix||'')+D.venue,x,y,w,size,Math.max(14,size-10),maxL||2,weight,fill,anchor,1.15):{svg:'',h:0};
  const as=Math.max(14,Math.round(size*0.72));const a=D.addr?block(D.addr,x,y+(v.h?v.h-size*0.1:0)+(v.h?as*0.4:0),w,as,Math.max(12,as-6),2,400,fill,anchor,1.2):{svg:'',h:0};return {svg:v.svg+(a.svg?`<g opacity="0.85">${a.svg}</g>`:''),h:v.h+a.h+(a.h?as*0.4:0)};}
 /* v494: logo style (globe / globe + Since 1924 / wordmark + Since 1924), colour or white. Wide logos keep their own
    proportions: the globe in Globe + Since 1924 is the same size as the standalone globe, the wordmark is drawn at 72% of that height (0.9 x 0.8), and both run as wide as their artwork; LS is how much wider than the globe box they are, so the text
    next to the logo can move over. */
 let LS=0,LOGO_RECT=null,PROBE=false;
 const GH=1243/1500; /* the standalone globe PNG is 1500x1243, so in its square box it is drawn at 83% height; the globe in Globe + Since 1924 uses exactly that height */
 const tiLogo=(D,x,y,s,maxW)=>{LS=0;const L=D.logo;
  if(!L||L.kind==='globe'){LOGO_RECT={x,y,w:s,h:s};return PROBE||!D.ti?'':`<image href="${D.ti}" x="${x}" y="${y}" width="${s}" height="${s}" preserveAspectRatio="xMidYMid meet"/>`;}
  let h=s*GH*(L.kind==='wordmark'?0.54:1),w=h*L.r;const mw=(maxW||s*3.2)*(L.kind==='wordmark'?0.75:1);if(w>mw){w=mw;h=w/L.r;}
  const right=x>W*0.6,lx=right?x+s-w:x,ly=y+(s-h)/2;LS=Math.max(0,Math.round(w-s));LOGO_RECT={x:lx,y:ly,w,h};
  return PROBE?'':`<image href="${L.href}" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" preserveAspectRatio="xMidYMid meet"/>`;};
 const short=u=>String(u||'').replace(/^https?:\/\//,'').replace(/\/$/,'');
 /* CTA: QR when a link exists, otherwise contact / Instagram */
 function cta(D,x,y,w,fg,box,qrDark,qmax){
  const cl=contactLines(D);
  if(D.url&&linkMode()){const u=short(D.url).replace(/^www\./,'');const lk=block(u,x,y+62,w,28,17,2,800,fg,'start',1.1);let o=T(RL('u'),x,y+24,16,800,fg)+lk.svg;let yy=y+62+lk.h+10;(cl.length?cl:[D.cta]).filter(Boolean).forEach((l,i)=>{o+=block(l,x,yy+i*26,w,17,13,1,500,fg).svg;});return o;}
  if(D.url){const q=Math.min(qmax||200,w*0.42),tw=w-q-24;const ct=measure(D.cta,17,600)>tw?D.cta.split(/\s*·\s*/)[0]:D.cta;let o=qr(D.url,x+w-q,y,q,qrDark||'#000','#fff')+T(RL('u'),x,y+28,20,800,fg)+block(ct,x,y+62,tw,24,17,1,600,fg).svg;
   (cl.length?cl:[short(D.url)]).forEach((l,i)=>{o+=block(l,x,y+104+i*32,tw,22,15,1,600,fg).svg;});return o;}
  const lines=[D.cta,...cl];return T('INFO & REGISTRATION',x,y+26,20,800,fg)+lines.map((l,i)=>block(l,x,y+66+i*35,w,26,16,1,600,fg).svg).join('');}
 /* v485: WhatsApp and Instagram are shown together (either or both), next to the registration QR when there is one */
 function contactLines(D){return [D.contact?'WhatsApp '+D.contact:'',D.ig?'IG @'+D.ig.replace(/^@/,'').replace(/^https?:\/\/(www\.)?instagram\.com\//,'').replace(/\/$/,''):''].filter(Boolean);}
 /* v646: helpers for the generic layouts */
 function posterLightV647(c,t){const m=/^#([0-9a-f]{6})$/i.exec(String(c||''));if(!m)return false;const n=parseInt(m[1],16);return (0.299*(n>>16)+0.587*(n>>8&255)+0.114*(n&255))/255>(t||0.6);}
 /* v647: on a light colour (white, light gold), text and icons drawn in white, a light tint or that colour turn dark ink.
    Not for layouts whose text sits on the photo (Full-bleed, Photo + info panel, Big typography). */
 function posterInkV647(b,P){const ink='#14213D',p=String(P).toLowerCase(),isW=v=>{v=String(v).toLowerCase();if(v==='white'||v===p)return true;let m=/^#([0-9a-f]{3})$/.exec(v);if(m)v='#'+m[1].split('').map(c=>c+c).join('');return posterLightV647(v,0.72);},rgbaW=/^rgba\(255,\s*255,\s*255,/;
  b=b.replace(/<text\b[^>]*>/g,t=>t.replace(/\sfill="([^"]*)"/,(m,v)=>isW(v)?` fill="${ink}"`:rgbaW.test(v)?` fill="${v.replace(rgbaW,'rgba(20,33,61,')}"`:m));
  b=b.replace(/<g\b[^>]*>/g,t=>t.replace(/\sstroke="([^"]*)"/,(m,v)=>isW(v)?` stroke="${ink}"`:m));
  return b.replace(/<rect\b[^>]*>/g,t=>/\sheight="[0-8](\.\d+)?"/.test(t)?t.replace(/\sfill="(#fff|#ffffff|white)"/i,` fill="${ink}"`):t);}
 function posterGradV651(b,D){const id=(D&&D.s&&D.s.v484Palette)||'',g=PAL_GRAD[id],P=String(D&&D.primary||'').toLowerCase(),pe=PALETTES.find(p=>p[0]===id);
  if(!g||!pe||String(pe[2]).toLowerCase()!==P)return b;let hit=false;/* only when that colour is really in use for this club */
  b=b.replace(/<(rect|path)\b[^>]*>/g,t=>{const f=/\sfill="([^"]*)"/.exec(t);if(!f||f[1].toLowerCase()!==P||/\sopacity="0?\.\d+"/.test(t))return t;
   if(t.startsWith('<rect')){const w=+(/\swidth="([\d.]+)"/.exec(t)||[])[1]||0,h=+(/\sheight="([\d.]+)"/.exec(t)||[])[1]||0;if(w<240||h<120)return t;}
   hit=true;return t.replace(/\sfill="[^"]*"/,' fill="url(#hdgPalGradV651)"');});
  return hit?`<defs><linearGradient id="hdgPalGradV651" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${g[0]}"/><stop offset="1" stop-color="${g[1]}"/></linearGradient></defs>`+b:b;}
 function posterNonGV646(club){const a=String(club&&club.area||'').trim();return /^[A-Z]/.test(a)&&a[0]!=='G';}
 const gIcon=(n,x,y,size,col)=>{const P={pin:'<path d="M16 29C16 29 5 19 5 12a11 11 0 0 1 22 0c0 7-11 17-11 17z"/><circle cx="16" cy="12" r="4"/>',chat:'<path d="M16 4a12 12 0 0 0-10.4 18L4 28l6.3-1.7A12 12 0 1 0 16 4z"/>',ig:'<rect x="5" y="5" width="22" height="22" rx="6.5"/><circle cx="16" cy="16" r="5.2"/><circle cx="22.4" cy="9.6" r="0.9"/>',ticket:'<path d="M4 9h24v4.5a2.5 2.5 0 0 0 0 5V23H4v-4.5a2.5 2.5 0 0 0 0-5z"/><path d="M12 10v12" stroke-dasharray="2.5 3"/>'};
  return `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${(size/32).toFixed(3)})" fill="none" stroke="${col}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${P[n]||''}</g>`;};
 function igHandle(D){return D.ig?'@'+D.ig.replace(/^@/,'').replace(/^https?:\/\/(www\.)?instagram\.com\//,'').replace(/\/$/,''):'';}
 /* the call to action, then one line each for WhatsApp and Instagram with an icon instead of a word label */
 function infoRows(D,x,y,w,fg,ic,o){o=o||{};const size=o.size||22,gap=o.gap||Math.round(size*1.8),is=Math.round(size*1.15);let svg='',yy=y;
  if(o.head){svg+=T(o.head,x,yy,o.headSize||18,800,o.headFill||fg);yy+=Math.round((o.headSize||18)*2);}
  if(o.cta!==false&&D.cta){const c=block(D.cta,x,yy,w,size,15,2,700,fg,'start',1.2);svg+=c.svg;yy+=c.h+Math.round(size*0.9);}
  [D.contact?['chat',D.contact]:null,igHandle(D)?['ig',igHandle(D)]:null].filter(Boolean).forEach(([n,t])=>{svg+=gIcon(n,x,yy-is*0.86,is,ic||fg)+block(t,x+is+12,yy,w-is-12,size-2,14,1,600,fg).svg;yy+=gap;});
  return {svg,h:yy-y};}
 /* ---------- six layouts ---------- */
 const R={};
 R.split=D=>{const P=D.primary,ink='#14213D';let o=`<rect width="${W}" height="${H}" fill="#F6F7FA"/><path d="M0 0H${W}V${H}H0Z" fill="#F6F7FA"/><circle cx="980" cy="120" r="420" fill="${P}" opacity="0.06"/>`;
  o+=tiLogo(D,70,64,120)+block(D.clubName.toUpperCase(),W-70,100,560,40,26,2,800,P,'end').svg+T([`Club #${D.clubNo}${D.meetingNo?' | Meeting #'+D.meetingNo:''}`],W-70,190,24,400,ink,'end');
  o+=T((D.event||`${D.fmt?D.fmt+' ':''}regular meeting`).toUpperCase(),70,300,26,600,ink);
  const th=block(D.theme.toUpperCase(),70,385,520,96,48,4,800,P,'start',1.0);o+=th.svg;let y=385+th.h+10;
  if(D.hook){const hk=block(D.hook,70,y,500,30,22,3,400,ink,'start',1.3);o+=hk.svg;y+=hk.h+20;}
  if(D.wod){o+=T('WORD OF THE DAY',70,y+20,22,600,ink)+T(D.wod.toUpperCase(),70,y+70,52,800,P);y+=90;if(D.pron){o+=T(D.pron,70,y+18,24,400,ink);y+=36;}if(D.def){const df=block(D.def,70,y+16,440,24,20,4,400,ink,'start',1.35);o+=df.svg;y+=df.h+10;}}
  const iy=330,ph=(D.venue||D.addr||D.fee)?(D.fee&&(D.venue||D.addr)?580:620):700;o+=D.photo?img(D.photo,610,iy,410,ph,'round'):art(610,iy,410,ph,P,'round','Add a picture');
  let by=Math.min(Math.max(y+40,920),1040);o+=`<rect x="70" y="${by-50}" width="80" height="4" fill="${P}"/>`;
  o+=T('DATE',70,by+10,26,800,ink)+T([D.dateLong,D.time].filter(Boolean),70,by+48,30,400,ink,'start',1.25);by+=130;
  let ry=iy+ph+50;if(D.venue||D.addr){const v=VA(D,610,ry+38,410,26,600,ink,'start','',1);o+=T('LOCATION',610,ry,24,800,ink)+v.svg;ry+=38+v.h+18;}if(D.fee)o+=drawFee(fitFee(D,410,22,2,800),610,ry-12,800,P,'start');
  o+=`<rect x="0" y="1150" width="${W}" height="200" fill="${P}"/>`+T('PART OF TOASTMASTERS INTERNATIONAL',70,1214,17,800,'rgba(255,255,255,.72)')+block('100 Years of Confident Voices',70,1262,470,30,20,2,700,'#fff','start',1.15).svg
   +(D.url?cta(D,600,1175,410,'#fff'):infoRows(D,600,1212,410,'#fff','#fff',{size:21,gap:38}).svg);
  return o;};
 R.field=D=>{const P=D.primary,gold='#E9C46A';let o=`<rect width="${W}" height="${H}" fill="${P}"/><rect width="${W}" height="${H}" fill="url(#vg)" opacity="0.35"/>`;
  o+=`<defs><linearGradient id="vg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient></defs>`;
  o+=tiLogo(D,60,50,120)+(D.clubLogoLine?`<image href="${D.clubLogoLine}" x="${200+LS}" y="80" width="${Math.min(820-LS,380)}" height="60" preserveAspectRatio="xMinYMid meet"/>`:block(D.clubName.toUpperCase(),200+LS,122,820-LS,34,22,1,700,'#fff').svg);
  o+=T(D.event?D.event+':':'Theme:',60,330,44,400,'#fff');const th=block(D.theme.toUpperCase(),60,430,540,110,52,D.hook?3:4,800,'#fff','start',0.98);o+=th.svg;let y=430+th.h+10;
  if(D.hook){const hk=block(D.hook,60,y+18,560,34,22,3,500,'#fff','start',1.25);o+=hk.svg;y+=hk.h+28;}
  o+=`<rect x="60" y="${y}" width="180" height="6" fill="${gold}"/>`;y+=70;
  if(D.wod)o+=T('WOD:',60,y,46,600,gold)+T(D.wod.toUpperCase(),60+measure('WOD: ',46,600),y,46,600,'#fff');
  o+=D.photo?img(D.photo,640,260,380,640,'round'):art(640,260,380,640,'rgba(255,255,255,.08)','round','Add a picture');
  o+=`<rect x="60" y="1000" width="6" height="200" fill="${gold}"/>`+block(D.dateShort.toUpperCase(),90,1060,520,56,34,1,800,'#fff').svg+(()=>{const v=VA(D,90,1110,520,30,600,'#fff','start','At ',1);return v.svg+(D.time?T(D.time,90,1110+(v.h||0)+(v.h?6:0),28,600,'#fff'):'');})();
  const feeBox=()=>D.fee?`<rect x="420" y="1230" width="300" height="80" rx="16" fill="${gold}"/>`+
   drawFee(fitFee(D,270,18,3,700),570,1230,700,P,'middle',80):'';
  if(D.url&&linkMode()){o+=feeBox();qrLink(D.url,0,0,230);const bh=qrLink.h+70,by=1310-bh;o+=`<rect x="770" y="${by}" width="250" height="${bh}" rx="10" fill="${gold}"/>`+T(RL('u'),895,by+42,22,800,P,'middle')+qrLink(D.url,780,by+56,230,P,gold);contactLines(D).forEach((l,i)=>{o+=block(l,90,1262+i*32,D.fee?310:640,22,14,1,600,'#fff').svg;});}
  else if(D.url){o+=feeBox()+`<rect x="770" y="1000" width="250" height="310" rx="10" fill="${gold}"/>`+T('RSVP',895,1048,30,800,P,'middle')+qr(D.url,800,1070,190,'#000','#fff')+block(short(D.url),895,1292,230,18,12,1,700,P,'middle').svg;
   contactLines(D).forEach((l,i)=>{o+=block(l,90,1262+i*32,D.fee?310:640,22,14,1,600,'#fff').svg;});}
  else{let ry=962;if(D.fee){o+=`<rect x="640" y="${ry}" width="380" height="74" rx="37" fill="${gold}"/>`+gIcon('ticket',656,ry+22,30,P)+
   drawFee(fitFee(D,310,18,3,800),690,ry,800,P,'start',74);ry+=74+62;}else ry+=40;
   o+=infoRows(D,640,ry,380,'#fff',gold,{size:24,cta:!D.fee&&!!D.cta}).svg;}
  return o;};
 R.phototop=D=>{const P=D.primary;let o=`<rect width="${W}" height="${H}" fill="#fff"/>`;
  o+=D.photo?img(D.photo,0,0,W,800,'rect'):art(0,0,W,800,P,'rect','Add a picture');
  o+=`<defs><linearGradient id="pt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".6" stop-color="#000" stop-opacity="0"/></linearGradient></defs><rect width="${W}" height="800" fill="url(#pt)"/>`;
  o+=block(D.event?`${D.clubName.toUpperCase()} · ${D.event.toUpperCase()}`:`${D.clubName.toUpperCase()} PRESENTS`,60,110,820,26,18,1,600,'#fff').svg+tiLogo(D,900,40,130);
  o+=block(D.theme.toUpperCase(),60,215,800,92,48,3,800,'#fff','start',1.02).svg;
  o+=`<line x1="600" y1="800" x2="600" y2="${H}" stroke="#111" stroke-width="3"/><line x1="600" y1="1000" x2="${W}" y2="1000" stroke="#111" stroke-width="3"/>`;
  const ht=block(D.hook||D.theme,50,880,510,34,24,2,700,'#111');o+=ht.svg;let y=880+ht.h+20;
  const body=[D.wod?`Word of the Day: ${D.wod}${D.def?' — '+D.def:''}`:'',D.fmt?`A ${D.fmt.toLowerCase()} meeting. No pressure, just a fun and supportive space to sharpen your speaking skills.`:''].filter(Boolean).join(' ');
  if(body)o+=block(body,50,y,510,24,18,9,400,'#222','start',1.4).svg;
  {const ds=Math.min(150,Math.round(150*190/Math.max(1,measure(D.day,150,400)))),lx=640+Math.round(measure(D.day,ds,400))+22,lw=1050-lx;
   o+=T(D.day,640,960,ds,400,'#111')+block('NEXT MEETING',lx,860,lw,28,18,1,800,'#111').svg+block(`${D.month.toUpperCase()}, ${D.year}`,lx,905,lw,26,16,1,400,'#111').svg+block(D.weekday.toUpperCase(),lx,941,lw,26,16,1,400,'#111').svg;}
  /* v496: details panel on one type scale (time/fee 22-24 medium, venue 26 bold, small print 16), everything wraps inside x 640-1040 */
  const X=640,CW=400,BOT=1328;let y2=1052;
  if(D.time){o+=T(D.time,X,y2,24,600,'#111');y2+=40;}
  if(D.venue||D.addr){const v=VA(D,X,y2,CW,26,800,'#111','start','',2);o+=v.svg;y2+=v.h+12;}
  if(D.fee){const f=block(D.fee,X,y2,CW,20,15,2,600,P,'start',1.25);o+=f.svg;y2+=f.h+14;}
  const cl=contactLines(D);
  if(D.url&&linkMode()){y2+=6;o+=T(RL('u'),X,y2,14,800,'#555');const lk=block(short(D.url).replace(/^www\./,''),X,y2+30,CW,26,15,1,800,P,'start',1.1);o+=lk.svg;y2+=30+lk.h;
   if(cl.length)o+=block(cl.join('  ·  '),X,Math.min(BOT,y2+8),CW,16,12,2,500,'#555','start',1.3).svg;}
  else if(D.url){const q=Math.max(96,Math.min(140,BOT-y2+6));const qy=Math.min(y2,BOT-q+16);o+=qr(D.url,X+CW-q,qy-14,q,'#000','#fff')+T(RL('u'),X,qy+14,14,800,'#555');
   cl.forEach((l,k)=>{o+=block(l,X,qy+44+k*24,CW-q-16,16,12,1,500,'#333').svg;});}
  else if(cl.length)o+=block(cl.join('  ·  '),X,y2+10,CW,18,13,2,600,'#111','start',1.35).svg;
  return o;};
 R.event=D=>{/* v501: modelled on Surabaya Toastmasters Club's posters (regular meeting + SATURNET networking) */
  const P=D.primary,Y='#F3D886',LY='#F5CB6E',S=st(),C=(typeof window.posterCopyV501==='function'&&window.posterCopyV501(D.club,D))||{};
  /* mixed-weight line: each piece is its own measured <text> (tspans don't survive every PNG export) */
  const pw=parts=>parts.filter(p=>p&&p.t).reduce((a,p,i)=>a+measure(p.t,p.size,p.w||400)+(i?(p.dx==null?8:p.dx):0),0);
  const TS=(parts,x,y,size,anchor)=>{const ps=parts.filter(p=>p&&p.t).map(p=>Object.assign({},p,{size}));let cx=anchor==='middle'?x-pw(ps)/2:x;return ps.map((p,i)=>{if(i)cx+=(p.dx==null?8:p.dx);const t=T(p.t,Math.round(cx),y,size,p.w||400,p.f||'#fff');cx+=measure(p.t,size,p.w||400);return t;}).join('');};
  let o=`<rect width="${W}" height="${H}" fill="${P}"/><rect width="${W}" height="${H}" fill="#000" opacity="0.06"/>`;
  /* top banner */
  o+=`<rect y="26" width="${W}" height="176" fill="#000" opacity="0.2"/>`;
  o+=block(C.head||'',W/2,70,960,21,15,1,800,LY,'middle').svg;const bt=block(C.text||'',W/2,102,900,19,14,2,400,'#fff','middle',1.42);o+=bt.svg;
  if(C.sessions)o+=block(C.sessions,W/2,102+bt.h+6,940,19,14,1,800,'#fff','middle').svg;
  /* header: Toastmasters logo + club (or series logo) left, club logo right */
  o+=tiLogo(D,52,226,104);const hx=172+LS;
  if(D.seriesLogo)o+=`<image href="${D.seriesLogo}" x="${hx}" y="236" width="${Math.max(220,560-LS)}" height="84" preserveAspectRatio="xMinYMid meet"/>`;
  else o+=block(D.clubName.toUpperCase(),hx,272,560-LS,22,15,1,800,'#fff').svg+block(`#${D.clubNo}${D.area?' | AREA '+D.area:''} | DIVISION G`,hx,300,560-LS,18,13,1,400,'#fff').svg;
  if(D.clubLogo)o+=`<image href="${D.clubLogo}" x="805" y="222" width="230" height="128" preserveAspectRatio="xMaxYMid meet"/>`;
  /* label, title, subtitle, word of the day */
  let y=400;o+=block(C.label||'',W/2,y,920,22,15,1,600,LY,'middle').svg;
  const ts=D.hook?54:62,th=block(D.theme.toUpperCase(),W/2,y+66,820,ts,36,2,800,'#fff','middle',1.04);o+=th.svg;let base=y+66+(th.lines-1)*th.size*1.04;
  if(D.hook){const hk=block(D.hook,W/2,base+46,780,22,16,2,600,LY,'middle',1.35);o+=hk.svg;base=base+46+(hk.lines-1)*hk.size*1.35;}
  if(D.wod){let fs=20;const parts=()=>[{t:'WORD OF THE DAY (WoD)',w:500,f:LY,size:fs},{t:D.wod,w:800,f:'#fff',size:fs,dx:12},{t:D.pron,w:400,f:'#fff',size:fs}];while(fs>14&&pw(parts())>960)fs--;base+=D.hook?40:46;o+=TS(parts(),W/2,base,fs,'middle');}
  /* date box */
  const tz={WIB:'GMT+7',WITA:'GMT+8',WIT:'GMT+9'}[String((D.club&&D.club.publicProfile&&D.club.publicProfile.timezone)||'').toUpperCase()]||'';
  const dl=D.dateLong?D.dateLong.replace(/ (\w{3})\w* (\d{4})$/,' $1 $2').replace(/, (\d) /,', 0$1 '):'',tl=D.time?(D.time+(tz?` (${tz})`:'')):'';
  const bw=Math.max(440,Math.min(560,Math.max(measure(dl,32,700),measure(tl,27,600))+90)),bx=W/2-bw/2,by=base+34;
  o+=`<rect x="${bx}" y="${by}" width="${bw}" height="94" fill="${Y}"/>`+block(dl,W/2,by+43,bw-40,32,22,1,700,P,'middle').svg+(tl?block(tl,W/2,by+80,bw-40,27,18,1,600,P,'middle').svg:'');
  /* middle: host | location · fee · dress code | theme picture */
  const mt=by+94+26,room=1138-mt;
  const fm=money(S.feeMember),fg=money(S.feeGuest),note=String(S.fee||'').trim(),hasFee=!!(fm||fg||note);
  const need=(D.venue||D.addr?118:0)+(hasFee?(fm||fg?(note?150:130):96):0)+(D.dress?82:0)||1,k=Math.max(0.72,Math.min(1,room/need));
  let cy=mt+Math.round(10*k);
  if(D.venue||D.addr){o+=T('MEETING LOCATION',W/2,cy+20,20,600,LY,'middle')+block(D.venue,W/2,cy+52,400,23,16,1,800,'#fff','middle').svg+(D.addr?block(D.addr,W/2,cy+80,400,19,13,2,400,'#fff','middle',1.3).svg:'');cy+=Math.round(118*k);}
  if(hasFee){o+=T('PARTICIPATION FEE',W/2,cy+20,20,600,LY,'middle');const fy=cy+36;
   if(fm||fg){const both=/free/i.test(fm||'free')&&/free/i.test(fg||'free'),code=(()=>{try{return clubPosterCode(D.club);}catch(_){return '';}})();const bx2=W/2-180;
    o+=`<rect x="${bx2}" y="${fy}" width="360" height="72" fill="none" stroke="#fff" stroke-width="2"/>`+T([`${code?code+' ':''}Members`,'Guests & VTMs'],bx2+20,fy+30,19,400,'#fff','start',1.25)+
     (both?T(['FREE OF','CHARGE'],bx2+340,fy+30,19,800,'#fff','end',1.25):T([String(fm||'—').toUpperCase(),String(fg||'—').toUpperCase()],bx2+340,fy+30,19,800,'#fff','end',1.25));
    if(note)o+=block(note,W/2,fy+98,400,17,13,1,500,'#fff','middle').svg;cy+=Math.round((note?150:130)*k);}
   else{o+=block(note,W/2,fy+30,400,20,14,2,600,'#fff','middle').svg;cy+=Math.round(96*k);}}
  if(D.dress){o+=T('DRESSCODE',W/2,cy+20,20,600,LY,'middle')+block(D.dress,W/2,cy+52,400,22,16,1,400,'#fff','middle').svg;}
  const r1=Math.round(122*Math.min(1,0.85+0.15*k)),hcx=188,hcy=mt+r1+8;
  if(D.person||D.personPhoto){o+=(D.personPhoto?img(D.personPhoto,hcx-r1,hcy-r1,r1*2,r1*2,'circle'):art(hcx-r1,hcy-r1,r1*2,r1*2,'rgba(255,255,255,.12)','circle','Host photo'));
   if(D.person){const nm=D.personEdu&&D.personFrom?D.person:('TM '+D.person).replace(/^TM (TM|DTM|TM\.) /i,'$1 ');o+=block(nm,70,hcy+r1+42,330,24,17,1,800,'#fff').svg;
    const role=(C.hostRole||D.personRole||'Toastmaster of the Meeting').toUpperCase(),rl=role.split(' ');const half=Math.ceil(rl.length/2);o+=T(rl.length>2?[rl.slice(0,half-(rl.length===4?0:0)).join(' '),rl.slice(half).join(' ')]:[role],70,hcy+r1+68,16,600,LY,'start',1.3);if(D.personFrom)o+=block('from '+D.personFrom,70,hcy+r1+(rl.length>2?112:92),330,15,12,2,500,'#fff','start',1.25).svg;}}
  const r2=Math.round(158*Math.min(1,0.85+0.15*k));o+=(D.photo?img(D.photo,955-r2,mt+8,r2*2,r2*2,'circle'):art(955-r2,mt+8,r2*2,r2*2,'rgba(255,255,255,.12)','circle','Theme picture'));
  /* bottom: online / note (left), info & registration (right) */
  const online=/hybrid|online|zoom/i.test(C.mode||D.fmt||'');
  if(online){o+=T('JOIN ONLINE FROM ANYWHERE',60,1186,19,600,LY);const cw=measure('JOIN ONLINE FROM ANYWHERE',19,600);o+=`<rect x="${70+cw}" y="1168" width="54" height="24" rx="3" fill="${Y}"/>`+T('FREE',97+cw,1186,14,800,P,'middle')+T('Zoom Meeting ID & Password',60,1220,20,800,'#fff')+T('will be shared in the WA Group',60,1248,19,400,'#fff');}
  else if(C.note||C.noteHead){if(C.noteHead)o+=block(C.noteHead,60,1182,430,22,16,1,800,LY).svg;if(C.note)o+=block(C.note,60,1212,430,17,13,3,400,'#fff','start',1.38).svg;}
  else o+=T('GUESTS WELCOME',60,1186,19,600,LY)+block(String(D.cta||'').replace(/^guests welcome\s*·?\s*/i,'')||'Just come along',60,1220,430,20,14,2,600,'#fff','start',1.3).svg;
  o+=`<rect x="512" y="1150" width="530" height="124" fill="#000" opacity="0.2"/>`;
  const qrOn=D.url&&!linkMode(),tw2=qrOn?380:490;o+=T('INFO & REGISTRATION',535,1186,19,600,LY);let ly=1218;
  const cn=String(S.contactName||'').trim(),cv=String(S.contactValue||'').trim().replace(/^club\s*#.*$/i,'');
  if(cn||cv){let fs=19;const parts=()=>[{t:cn,w:800,f:'#fff',size:fs},{t:cv?(cn?'WA ':'WA ')+cv:'',w:400,f:'#fff',size:fs}];while(fs>13&&pw(parts())>tw2)fs--;o+=TS(parts(),535,ly,fs);ly+=28;}
  if(D.ig){o+=block('IG @'+D.ig.replace(/^@/,''),535,ly,tw2,19,13,1,400,'#fff').svg;ly+=28;}
  if(D.url&&!qrOn)o+=block(short(D.url).replace(/^www\./,''),535,Math.min(ly,1262),tw2,19,13,1,800,LY).svg;
  if(qrOn)o+=qr(D.url,930,1160,104,'#000','#fff');
  /* footer */
  o+=`<rect y="1290" width="${W}" height="60" fill="#000" opacity="0.2"/>`+T('FOLLOW US ON SOCIAL MEDIA',40,1328,17,800,'#fff')+(D.ig?block('@'+D.ig.replace(/^@/,''),1040,1328,420,18,13,1,500,'#fff','end').svg:'');
  return o;};
 R.minimal=D=>{/* v503: Bali Speakers Club's own template. Cream or orange background; the picture can keep its colours or be
     recoloured into the poster's palette (pink line-art look on cream, light orange on orange). */
  const S=st(),bsc=/bali speakers/i.test((D.club&&D.club.name)||''),orange=S.v503Bg==='orange',tinted=S.v503Pic!=='original';
  const custom=!!S.v484Palette,bg=orange?(custom||!bsc?D.primary:'#D4512C'):'#FAF7F2',ink=orange?'#FFFFFF':(custom||!bsc?D.primary:'#C8553D');
  const duo=orange?['#B9401C','#F6AE68']:[custom||!bsc?ink:'#D9667A','#FAF7F2'];
  let o=`<rect width="${W}" height="${H}" fill="${bg}"/>`;const u=(++uid)+Math.random().toString(36).slice(2,6);
  /* header: club logo (+ club number), tagline, Toastmasters logo */
  if(D.clubLogo){const tint=D.clubLogoTint||orange;o+=(tint?`<defs><filter id="ti${u}" color-interpolation-filters="sRGB"><feFlood flood-color="${ink}"/><feComposite in2="SourceAlpha" operator="in"/></filter></defs>`:'')+`<image href="${D.clubLogo}" x="76" y="84" width="176" height="124" preserveAspectRatio="xMidYMid meet"${tint?` filter="url(#ti${u})"`:''}/>`;}
  else{const words=String(D.clubName).split(/\s+/).filter(Boolean),lw=Math.max(...words.map(w=>measure(w,34,800)),1),sz=Math.max(18,Math.min(34,Math.floor(34*176/lw)));const nb=block(D.clubName,164,0,176,sz,sz,3,800,ink,'middle',1.0);o+=block(D.clubName,164,146-nb.h/2+sz*0.8,176,sz,sz,3,800,ink,'middle',1.0).svg;}
  if(orange&&D.clubNo)o+=T('#'+D.clubNo,164,236,20,500,ink,'middle');
  const tl=tiLogo(D,852,70,166);
  if(D.tagline){const tx=268,tw=(1018-(166+LS))-26-tx,tb=block(D.tagline,tx,0,tw,27,17,3,400,ink,'start',1.33);o+=block(D.tagline,tx,150-tb.h/2+22,tw,27,17,3,400,ink,'start',1.33).svg;}
  o+=tl;
  /* title + subtitle measured first; the picture takes what is left between the header and the title */
  const tp=block(D.theme.toLowerCase(),W/2,0,980,68,40,2,500,ink,'middle',1.05),hp=D.hook?block(D.hook.toLowerCase(),W/2,0,940,44,26,2,400,ink,'middle',1.12):null;
  const labH=D.event?44:0,textH=tp.h+(hp?hp.h+4:0)+labH,textBottom=918,textTop=textBottom-textH,picTop=250,picBot=textTop-18,ph=Math.max(260,picBot-picTop);
  if(D.photo){if(tinted){
    const alpha=!!S.backgroundImageAlpha,dd=alpha&&orange?['#FBD8B4','#F6AE68']:duo;/* transparent line art on orange: light lines */
    const f=c=>[parseInt(c.slice(1,3),16)/255,parseInt(c.slice(3,5),16)/255,parseInt(c.slice(5,7),16)/255].map(v=>v.toFixed(3));const a=f(dd[0]),b=f(dd[1]);
    o+=`<defs><filter id="du${u}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0.30 0.59 0.11 0 0 0.30 0.59 0.11 0 0 0.30 0.59 0.11 0 0 0 0 0 1 0"/><feComponentTransfer><feFuncR type="table" tableValues="${a[0]} ${b[0]}"/><feFuncG type="table" tableValues="${a[1]} ${b[1]}"/><feFuncB type="table" tableValues="${a[2]} ${b[2]}"/></feComponentTransfer></filter>
     <filter id="fb${u}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="22"/></filter><mask id="mk${u}" maskUnits="userSpaceOnUse" x="0" y="${picTop-60}" width="${W}" height="${ph+120}"><rect x="96" y="${picTop+30}" width="${W-192}" height="${ph-60}" rx="30" fill="#fff" filter="url(#fb${u})"/></mask></defs>`;
    /* transparent pictures need no fade: only their lines are recoloured. Photos get a soft, even edge (no oval). */
    o+=alpha?`<g filter="url(#du${u})">${img(D.photo,60,picTop,W-120,ph,'rect')}</g>`:`<g mask="url(#mk${u})"><g filter="url(#du${u})">${img(D.photo,60,picTop,W-120,ph,'rect')}</g></g>`;}
   else o+=img(D.photo,110,picTop,W-220,ph,'round');}
  else o+=`<g opacity="0.45">${art(W/2-Math.min(230,ph/2),picTop,Math.min(460,ph),Math.min(460,ph),orange?'#F6AE68':'#E9A3AE','circle','Add a picture')}</g>`;
  if(D.event)o+=T(D.event.toLowerCase(),W/2,textTop+26,28,600,ink,'middle');const ty=textTop+labH+Math.round(tp.size*0.82);o+=block(D.theme.toLowerCase(),W/2,ty,980,68,40,2,500,ink,'middle',1.05).svg;
  if(hp)o+=block(D.hook.toLowerCase(),W/2,ty+Math.round((tp.lines-1)*tp.size*1.05+hp.size*1.18),940,44,26,2,400,ink,'middle',1.12).svg;
  /* bottom left: word of the day, venue with pin, recommended order / non-member fee */
  const lo=v=>String(v||'').toLowerCase();let ly=992;
  if(D.wod){o+=T('word of the day',112,ly,23,400,ink)+block(lo(D.wod),112,ly+42,480,40,26,1,500,ink).svg;ly+=96;}
  if(D.venue||D.addr){const vx=152;o+=`<path d="M100 ${ly-10}c-14 0-25 11-25 25 0 19 25 47 25 47s25-28 25-47c0-14-11-25-25-25zm0 35a10 10 0 1 1 0-20 10 10 0 0 1 0 20z" fill="${ink}"/>`;
   const vb=block(lo(D.venue||D.addr),vx,ly+18,440,30,20,1,400,ink);o+=vb.svg;let yy=ly+18+vb.h;if(D.venue&&D.addr){const ab=block(lo(D.addr),vx,yy+4,440,30,18,1,400,ink);o+=ab.svg;yy+=ab.h+4;}ly=yy+18;}
  const fm=money(S.feeMember),fg=money(S.feeGuest),fee=v=>lo(v).replace(/^idr\s*/,'').replace(/^rm\b/,'RM'),note=lo(S.fee);
  if(note){const nb=block(note,152,ly,430,22,15,2,400,ink,'start',1.25);o+=`<g opacity="0.85">${nb.svg}</g>`;ly+=nb.h+16;}
  if(fg&&!/free/.test(fg)){if(!fm||/free/.test(fm))o+=T('and for non-member',152,ly,23,700,ink)+T(`meeting fee : ${fee(fg)} per person`,152,ly+28,23,400,ink);else o+=T(`members ${fee(fm)} · guests ${fee(fg)}`,152,ly,23,700,ink);}
  else if(fm&&!/free/.test(fm))o+=T(`meeting fee : ${fee(fm)} per person`,152,ly,23,700,ink);
  /* bottom right: networking time, date pill, time, contact box */
  const R=1028;let ry=1006;const net=String(S.v503Net||'').trim();
  if(net){o+=T(['networking','starts from '+net.replace(/:/g,'.').toLowerCase()],R,ry,25,400,ink,'end',1.2);ry+=62;}else ry+=20;
  const d=D.weekday&&D.day?`${D.weekday.slice(0,3).toLowerCase()} ${D.month.toLowerCase()} ${D.day}`:lo(D.dateShort),dw=Math.max(240,Math.min(330,measure(d,38,700)+64)),dx=R-dw;
  o+=`<rect x="${dx}" y="${ry}" width="${dw}" height="64" rx="32" fill="none" stroke="${ink}" stroke-width="2.5"/>`+block(d,dx+dw/2,ry+45,dw-40,38,24,1,700,ink,'middle').svg;
  if(D.time)o+=T(lo(D.time).replace(/:/g,'.').replace(/\s*[–—]\s*/g,' - '),dx+dw/2,ry+108,28,400,ink,'middle');
  const cy=ry+140,handle=D.ig?D.ig.replace(/^@/,''):'',qrOn=D.url&&!linkMode();
  if(handle||D.contact||D.url){const lines=[];if(handle)lines.push(['ig',handle]);else if(D.contact)lines.push(['',D.contact]);if(D.url&&!qrOn)lines.push(['',short(D.url).replace(/^www\./,'')]);
   const bw=Math.max(260,Math.min(330,Math.max(...lines.map(l=>measure(l[1],24,400)+(l[0]?40:0)))+48)),bx=R-bw,bh=44+lines.length*32;
   o+=`<rect x="${bx}" y="${cy}" width="${bw}" height="${bh}" rx="16" fill="none" stroke="${ink}" stroke-width="2"/>`+T(D.url&&!handle?'register:':'contact us:',R-22,cy+36,23,700,ink,'end');
   lines.forEach((l,i2)=>{const yy=cy+70+i2*32,tx=R-22;o+=block(l[1],tx,yy,bw-(l[0]?72:44),24,14,1,400,ink,'end').svg;if(l[0]){const w2=Math.min(bw-72,measure(l[1],24,400));const ix=tx-w2-30;o+=`<rect x="${ix}" y="${yy-19}" width="21" height="21" rx="6" fill="none" stroke="${ink}" stroke-width="2"/><circle cx="${ix+10.5}" cy="${yy-8.5}" r="5" fill="none" stroke="${ink}" stroke-width="2"/><circle cx="${ix+16.5}" cy="${yy-14.5}" r="1.3" fill="${ink}"/>`;}});
   if(qrOn)o+=T(RL('l'),bx-80,cy+4,15,600,ink,'middle')+qr(D.url,bx-140,cy+14,120,orange?'#000':'#000','#fff');}
  return o;};
 R.fullbleed=D=>{const P=D.primary;let o=D.photo?img(D.photo,0,0,W,H,'rect'):art(0,0,W,H,P,'rect','');
  o+=`<defs><linearGradient id="fb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B1630" stop-opacity=".55"/><stop offset=".45" stop-color="#0B1630" stop-opacity=".25"/><stop offset="1" stop-color="#0B1630" stop-opacity=".92"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#fb)"/>`;
  o+=tiLogo(D,60,50,130)+(LS?'':`<rect x="215" y="70" width="3" height="90" fill="#fff"/>`)+block(D.clubName.toUpperCase(),240+LS,112,560,40,24,1,800,'#fff').svg+T(`Club #${D.clubNo}${/^[A-Z]/.test(D.area||'')?' · Division '+D.area[0]:''} · District 87`,240+LS,150,22,400,'#fff');
  o+=T(D.event?D.event+':':'Meeting Theme:',90,420,36,400,'#fff');const th=block(D.theme,90,530,880,104,56,D.hook?2:3,800,'#fff','start',1.0);o+=th.svg;let y=530+th.h;
  if(D.hook){const hk=block(D.hook,90,y+4,880,38,24,2,500,'#fff','start',1.25);o+=hk.svg;y+=hk.h+24;}
  if(D.wod)o+=T(`Word of the Day “${D.wod}”`,90,y+10,34,400,'#fff');
  {const dw=D.person?600:880,one=[D.dateLong,D.time].filter(Boolean).join(' · ');if(measure(one,34,700)<=dw)o+=block(one,90,y+80,dw,34,22,1,700,'#fff').svg;else o+=block(D.dateLong,90,y+80,dw,34,22,1,700,'#fff').svg+(D.time?block(D.time,90,y+124,dw,34,22,1,700,'#fff').svg:'');}
  if(D.person){o+=(D.personPhoto?img(D.personPhoto,730,780,260,260,'circle'):'')+T(D.personEdu?['Educational','Speaker']:['Toastmaster of','the Meeting'],860,D.personPhoto?760:900,30,700,'#fff','middle',1.1)+block(D.personEdu&&D.personFrom?D.person:'TM '+D.person.replace(/^TM /,''),860,D.personPhoto?1080:1000,300,30,20,1,700,'#fff','middle').svg+(D.personFrom?block('from '+D.personFrom,860,D.personPhoto?1112:1032,300,17,13,2,500,'#fff','middle',1.25).svg:'');}
  o+=`<rect x="0" y="1150" width="${W}" height="200" fill="#000" opacity="0.5"/>`;
  /* v655: align both footer columns by their top edge and fit the fee beneath the venue. */
  const top=1172,venueY=top+51;
  o+=block(D.event||(D.fmt?`${D.fmt} meeting`:'Regular meeting'),60,top+20,430,28,20,1,800,'#fff').svg;
  let feeTop=top+33;
  if(D.venue||D.addr){
   const venue=VA(D,100,venueY,390,22,700,'#fff','start','',1);
   o+=gIcon('pin',60,venueY-24,28,'#fff')+venue.svg;
   feeTop=venueY+venue.h+3;
  }
  if(D.fee)o+=drawFee(fitFee(D,390,20,2,700),100,feeTop,700,'#fff','start');
  o+=`<rect x="520" y="${top}" width="2" height="154" fill="#fff" opacity="0.3"/>`+
   (D.url?cta(D,550,top-12,470,'#fff',null,null,136):infoRows(D,550,top+16,470,'#fff','#fff',{size:22,gap:40}).svg);
  return o;};
 R.typo=D=>{const P=D.primary,Y='#F3D886'; /* v596: STC gold, softer than the old #F2C94C */const bg=D.photo||D.personPhoto,face=D.photo&&D.personPhoto?D.personPhoto:'';const sfx=(++uid)+Math.random().toString(36).slice(2,7),gid='tg'+sfx,fid='ts'+sfx;
  let o=`<rect width="${W}" height="${H}" fill="${P}"/>`;
  if(bg)o+=img(bg,0,0,W,H,'rect')+`<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P}" stop-opacity="0.92"/><stop offset="0.22" stop-color="${P}" stop-opacity="0.55"/><stop offset="0.5" stop-color="${P}" stop-opacity="0.25"/><stop offset="0.72" stop-color="#000" stop-opacity="0.35"/><stop offset="1" stop-color="#000" stop-opacity="0.85"/></linearGradient><filter id="${fid}" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="4" stdDeviation="10" flood-color="#000" flood-opacity="0.45"/></filter><radialGradient id="r${gid}" cx="1" cy="0.86" r="0.72"><stop offset="0" stop-color="#000" stop-opacity="0.62"/><stop offset="0.5" stop-color="#000" stop-opacity="0.36"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient><radialGradient id="l${gid}" cx="0" cy="0.9" r="0.55"><stop offset="0" stop-color="#000" stop-opacity="0.45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#${gid})"/><rect width="${W}" height="${H}" fill="url(#r${gid})"/><rect width="${W}" height="${H}" fill="url(#l${gid})"/>`;
  const sh=bg?` filter="url(#${fid})"`:'';
  o+=tiLogo(D,70,50,110)+block(`${D.clubName} Presents`,200+LS,100,Math.max(200,330-LS),30,20,2,700,Y,'start',1.05).svg+(D.event?block(D.event.toUpperCase(),W-80,96,460,26,18,1,800,Y,'end').svg+block(D.wod?'Word of the Day: '+D.wod:'',W-80,134,460,21,15,1,600,Y,'end').svg:block(D.wod?'Word of the Day: '+D.wod:'',W-80,110,460,26,18,2,700,Y,'end',1.15).svg);
  const words=D.theme.toLowerCase().split(/\s+/).filter(Boolean);const big=words.length<=4?words:[words.slice(0,Math.ceil(words.length/2)).join(' '),words.slice(Math.ceil(words.length/2)).join(' ')];
  /* v508: both bottom columns are stacked upward from the same bottom line, so they end level */
  const BOT=1262;/* v510: bottom margin ~88px to match the header's top margin */const L=[],R=[];
  /* right column, top to bottom */
  if(D.person&&D.personEdu){R.push({t:'education session by',x:W-80,s:21,w:600,f:Y,a:'end',max:440,n:1,gap:14});R.push({t:D.person,s:34,w:800,f:Y,a:'end',max:440,n:1,gap:10});if(D.personFrom)R.push({t:'from '+D.personFrom,s:18,w:500,f:'#fff',a:'end',max:400,n:2,lh:1.25,gap:8});}
  else if(D.person){R.push({t:'by',s:34,w:800,f:Y,a:'end',max:440,n:1,gap:8});R.push({t:D.person,s:34,w:800,f:Y,a:'end',max:440,n:1,gap:6});}
  if(D.venue)R.push({t:'@ '+D.venue,s:28,w:700,f:Y,a:'end',max:360,n:1,gap:R.length?34:0});
  if(D.addr){const ap=String(D.addr).split(/\s*,\s*/),al=ap.length>1?[ap[0],ap.slice(1).join(', ')]:[D.addr];R.push({lines:al,s:al.every(l=>measure(l,19,500)<=380)?19:15,w:500,f:'#fff',a:'end',lh:1.3,gap:D.venue?10:34});}
  if(D.url&&linkMode()){const u=short(D.url).replace(/^www\./,''),parts=u.match(/[^\/?&=]+[\/?&=]?|[\/?&=]/g)||[u];let fs=34,ls=[];
   for(;fs>=18;fs--){ls=[];let cur='';for(const p of parts){if(cur&&measure(cur+p,fs,800)>380){ls.push(cur);cur=p;}else cur+=p;}if(cur)ls.push(cur);if(ls.length<=2&&ls.every(l=>measure(l,fs,800)<=380))break;}
   R.push({t:RL('u'),s:17,w:800,f:Y,a:'end',max:400,n:1,gap:36});R.push({lines:ls,s:fs,w:800,f:'#fff',a:'end',lh:1.12,gap:10});}
  else if(D.url){R.push({t:RL('u'),s:17,w:800,f:Y,a:'end',max:400,n:1,gap:36});R.push({qr:160,gap:12});}
  /* left column, top to bottom */
  if(D.fee)L.push({lines:String(D.fee).split(/\s*·\s*/).filter(Boolean).map(l=>l.replace(/\bIDR\s*/i,'')),s:22,w:700,f:'#fff',a:'start',lh:1.25,gap:0});
  /* v596: date and time are separate lines with their own weight (was one heavy three-line block) */if(D.dateLong)L.push({t:D.dateLong,s:28,w:700,f:Y,a:'start',max:440,n:2,lh:1.12,gap:L.length?16:0});if(D.time)L.push({t:D.time,s:24,w:500,f:'#fff',a:'start',max:440,n:1,gap:L.length?(D.dateLong?10:16):0});
  const cl=contactLines(D).join('   ·   ');if(cl)L.push({t:cl,s:24,w:700,f:Y,a:'start',max:D.url?560:900,n:1,gap:46});
  /* lay out a column bottom-up: each text item's last baseline sits just above the next item */
  const place=(items,x)=>{let out='',cur=BOT,top=BOT;for(let k=items.length-1;k>=0;k--){const it=items[k];
    if(it.qr){const qy=cur-it.qr+12;out+=qr(D.url,W-80-it.qr,qy,it.qr,'#000','#fff');top=qy;cur=qy-(k?it.gap:0);continue;}
    let lines,sz;if(it.lines){lines=it.lines;sz=it.s;}else{const f=fit(it.t,it.max,it.s,Math.max(12,Math.round(it.s*0.65)),it.n,it.w);lines=f.lines;sz=f.size;}
    const lh=it.lh||1.12,first=cur-(lines.length-1)*sz*lh;out+=T(lines,x,Math.round(first),sz,it.w,it.f,it.a,lh);top=first-sz*0.78;
    cur=top-(it.gap||0)-(k?items[k-1].s*0.22:0);}
   return {svg:out,top};};
  const rc=place(R,W-80),lc=place(L,80);
  /* v596: the title and subtitle are fitted into the space above both bottom columns (moved up, then scaled down if needed),
     so the subtitle never runs into the fee/date or host lines; the subtitle also sits closer under the title */
  const colTop=Math.min(lc.top,face?rc.top-220:rc.top)-44,headTop=200;
  const head=(sc,y0)=>{let y=y0,tt='',firstSz=0,lastSz=0;big.forEach((w,i)=>{const f=fit(w,920,Math.round((i===big.length-1?220:150)*sc),Math.max(40,Math.round(60*sc)),1,800);if(!i)firstSz=f.size;lastSz=f.size;tt+=T(f.lines,i%2?W-80:100,y,f.size,800,Y,i%2?'end':'start',1);y+=f.size*0.95;});
    const lastBase=y-lastSz*0.95;let bottom=lastBase+lastSz*0.22;
    if(D.hook){const hs=Math.max(24,Math.round(34*Math.min(1,sc+0.1))),hy=Math.round(bottom+30+hs*0.75),hk=block(D.hook,100,hy,660,hs,22,3,600,'#fff','start',1.2);tt+=hk.svg;bottom=hy+hk.h-hk.size*1.2+hk.size*0.25;}
    return {svg:tt,bottom,top:y0-firstSz*0.75};};
  let sc=1,y0=420,hd=head(sc,y0);
  for(let k=0;k<10&&hd.bottom>colTop;k++){const room=hd.top-headTop;if(room>0){y0-=Math.min(room,hd.bottom-colTop);hd=head(sc,y0);if(hd.bottom<=colTop)break;}sc*=0.92;hd=head(sc,y0);}
  o+=`<g${sh}>${hd.svg}</g>`;
  if(!bg){const ay=Math.min(Math.round(hd.bottom+20),860);o+=art(330,ay,420,H-ay,'rgba(0,0,0,.18)','rect','Add a picture');}
  if(face)o+=img(face,W-80-170,rc.top-210,170,170,'circle')+`<circle cx="${W-80-85}" cy="${rc.top-125}" r="85" fill="none" stroke="${Y}" stroke-width="5"/>`;
  o+=`<g${sh}>${rc.svg}${lc.svg}</g>`;
  return o;};
 R.banner=D=>{const P=D.primary,Y='#F3D886'; /* v596: STC gold, softer than the old #E9D45A */let o=`<rect width="${W}" height="${H}" fill="${P}"/>`;
  o+=tiLogo(D,W-150,24,110);
  o+=block(`${D.clubName.toUpperCase()} PRESENTS${D.event?' · '+D.event.toUpperCase():''}`,44,86,820-LS,26,18,1,800,Y).svg;
  /* v507: condensed headline (the poster font squeezed to 56% width), one line when it fits at a big size, like BTC's posters */
  const SX=0.56,TT=D.theme.toUpperCase(),one=Math.min(D.hook?280:330,Math.floor(1020/Math.max(1,measure(TT,1,800)*SX)));let top;
  if(one>=150){const base=118+Math.round(one*0.76);o+=`<g transform="translate(${W/2} ${base}) scale(${SX} 1)">${T(TT,0,0,one,800,Y,'middle')}</g>`;top=base+28;}
  else{const f=fit(TT,1020/SX,D.hook?200:230,80,2,800);const b0=118+Math.round(f.size*0.76);o+=`<g transform="translate(${W/2} ${b0}) scale(${SX} 1)">${T(f.lines,0,0,f.size,800,Y,'middle',0.86)}</g>`;top=b0+Math.round(f.size*0.86*(f.lines.length-1))+28;}
  if(D.hook){const hk=block(D.hook,W/2,top+18,980,38,24,2,600,'#fff','middle',1.2);o+=hk.svg;top+=hk.h+24;}
  /* v497: the picture runs up behind the title (bottom edge unchanged), fades into the club colour where the title sits,
     and gets a light colour wash (slightly desaturated + club-colour tint) so every photo matches the poster */
  if(D.photo){const k=(++uid)+Math.random().toString(36).slice(2,6),PB=1210,t0=Math.max(0.05,(top-60)/PB),t1=Math.min(0.9,(top+170)/PB);
   o=o.replace(`<rect width="${W}" height="${H}" fill="${P}"/>`,`<rect width="${W}" height="${H}" fill="${P}"/><defs><filter id="bw${k}" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0.78"/></filter><linearGradient id="bg${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P}" stop-opacity="0.97"/><stop offset="${(t0*0.6).toFixed(3)}" stop-color="${P}" stop-opacity="0.92"/><stop offset="${t0.toFixed(3)}" stop-color="${P}" stop-opacity="0.72"/><stop offset="${t1.toFixed(3)}" stop-color="${P}" stop-opacity="0.18"/><stop offset="1" stop-color="${P}" stop-opacity="0.16"/></linearGradient></defs><g filter="url(#bw${k})">${img(D.photo,0,0,W,PB,'rect')}</g><rect width="${W}" height="${PB}" fill="url(#bg${k})"/>`);}
  else o+=art(0,top,W,1210-top,'rgba(0,0,0,.18)','rect','Add a picture');
  if(D.wod)o+=`<rect x="${W-420}" y="${top+40}" width="370" height="140" fill="${P}" opacity="0.85"/>`+T('WORD OF THE DAY',W-235,top+90,24,700,'#fff','middle')+block(D.wod,W-235,top+150,340,52,30,1,800,'#fff','middle').svg;
  if(D.person&&D.personEdu){const pp=D.personPhoto,bw=pp?500:400,tw=bw-40-(pp?150:0);o+=`<rect x="40" y="${1210-190}" width="${bw}" height="160" fill="${P}" opacity="0.85"/>`+T('EDUCATION SESSION BY',60,1210-146,19,800,Y)+block(D.person.toUpperCase(),60,1210-106,tw,32,20,1,800,Y).svg+(D.personFrom?block('from '+D.personFrom,60,1210-74,tw,18,13,2,500,'#fff','start',1.25).svg:'');
   if(pp)o+=img(pp,40+bw-150,1210-180,140,140,'circle')+`<circle cx="${40+bw-80}" cy="${1210-110}" r="70" fill="none" stroke="${Y}" stroke-width="4"/>`;}
  else if(D.person){const pp=D.personPhoto,bw=pp?470:330;o+=`<rect x="40" y="${1210-190}" width="${bw}" height="160" fill="${P}" opacity="0.85"/>`+T(['WITH','TOASTMASTER'],60,1210-140,28,800,Y,'start',1.05)+block(D.person.toUpperCase(),60,1210-70,pp?300:300,34,22,1,800,Y).svg;
   if(pp)o+=img(pp,40+bw-150,1210-180,140,140,'circle')+`<circle cx="${40+bw-80}" cy="${1210-110}" r="70" fill="none" stroke="${Y}" stroke-width="4"/>`;}
  /* v504: one bold info line like BTC's posters ("FRI, 24 APR 2026   7PM @ ZODIACXII, DPS   M: 55K, G: 65K") + a small contact line */
  {const S=st(),cm=v=>{const m=money(v);return m?String(m).replace(/^IDR\s*/i,'').toUpperCase():'';},fm=cm(S.feeMember),fg=cm(S.feeGuest);
   const feeTxt=fm||fg?(fm&&fg&&fm===fg?fm:`M: ${fm||'-'}, G: ${fg||'-'}`):String(D.fee||'').toUpperCase();
   const tt=String(D.time||'').replace(/:00(?=\s*[AP]M)/gi,'').replace(/\s+(AM|PM)/gi,'$1').toUpperCase();
   /* only a known city is added, as its short code (Denpasar → DPS); otherwise the venue alone */
   const CITY={denpasar:'DPS',surabaya:'SBY',makassar:'MKS',jakarta:'JKT',malang:'MLG',canggu:'CANGGU',ubud:'UBUD'};
   const cityKey=String(D.addr||'').toLowerCase().split(/[,·]/).map(x=>x.trim().replace(/\s*\d{5}$/,'')).reverse().find(x=>CITY[x]),vlow=String(D.venue||'').toLowerCase();
   const at=D.venue?`@ ${D.venue.toUpperCase()}${cityKey&&!vlow.includes(cityKey)?', '+CITY[cityKey]:''}`:'';
   const main=[D.dateShort.toUpperCase(),[tt,at].filter(Boolean).join(' '),feeTxt].filter(Boolean).join('  ·  ');
   const cl=contactLines(D);o+=`<rect x="0" y="1200" width="${W}" height="150" fill="${Y}"/>`+block(main,W/2,cl.length?1268:1286,1030,40,20,1,800,P,'middle').svg+(cl.length?block(cl.join('  ·  '),W/2,1318,1000,22,14,1,600,P,'middle').svg:'');}
  if(D.url&&linkMode()){qrLink(D.url,0,0,230);const bh=qrLink.h+40,by=1180-bh;o+=`<rect x="${W-270}" y="${by}" width="230" height="${bh}" rx="12" fill="#fff"/>`+T(RL('u'),W-155,by+28,15,800,P,'middle')+qrLink(D.url,W-270,by+34,230,P,'#fff');}
  else if(D.url)o+=`<rect x="${W-250}" y="${1210-250}" width="210" height="230" rx="12" fill="#fff"/>`+T(RL('u'),W-145,1210-222,15,800,P,'middle')+qr(D.url,W-240,1210-212,190,'#000','#fff');
  return o;};
 R.datehero=D=>{const P=D.primary;let o=`<rect width="${W}" height="${H}" fill="#F4F1EA"/><rect width="420" height="${H}" fill="${P}"/>`;
  o+=tiLogo(D,60,60,120,320)+T(D.weekday.toUpperCase(),60,330,34,700,'#fff')+T(D.day,40,560,280,800,'#fff')+T([D.month.toUpperCase(),D.year],60,640,46,700,'#fff','start',1.15)+T(D.time,60,780,32,600,'#fff');
  const dv=VA(D,60,880,320,30,700,'#fff','start','',2);o+=dv.svg;
  if(D.fee){
   const fy=Math.max(1010,880+dv.h+46),f=fitFee(D,256,19,3,700);
   const height=Math.max(60,Math.ceil(f.lines.length*f.size*1.15+26));
   o+=`<rect x="60" y="${fy}" width="320" height="${height}" rx="16" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="2"/>`+
    gIcon('ticket',76,fy+(height-26)/2,26,'#fff')+drawFee(f,104,fy,700,'#fff','start',height);
  }
  /* v656: the club line and event label sit below the club name, which may take two lines */
  {const nb=block(D.clubName.toUpperCase(),480,110,540,28,18,2,800,P),cy=110+Math.round((nb.lines-1)*nb.size*1.12)+40;
   o+=nb.svg+T(`Club #${D.clubNo}${D.area?' · Area '+D.area:''}`,480,cy,22,400,'#555')+(D.event?T(D.event.toUpperCase(),480,cy+60,26,800,P):'');}
  const th=block(D.theme,480,320,540,86,46,4,800,'#111','start',1.0);o+=th.svg;let y=320+th.h;if(D.hook){const h=block(D.hook,480,y+10,540,32,22,3,400,'#333','start',1.25);o+=h.svg;y+=h.h+10;}
  const py=Math.max(y+30,620),pe=Math.max(900,py+180);o+=D.photo?img(D.photo,480,py,540,pe-py,'round'):art(480,py,540,pe-py,P,'round','Add a picture');
  let by=pe+96;if(D.wod){o+=T('WORD OF THE DAY',480,by,20,700,P)+block(D.wod,480,by+50,540,44,28,1,800,'#111').svg;by+=124;}
  o+=D.url?cta(D,480,by-20,540,'#111','','#000',150):infoRows(D,480,by,540,'#111',P,{size:25}).svg;return o;};
 R.pill=D=>{const P=D.primary,C='#F2A65A';let o=`<rect width="${W}" height="${H}" fill="${P}"/>`;
  o+=tiLogo(D,120,80,120)+block(D.clubName.toUpperCase()+(D.event?' · '+D.event.toUpperCase():''),260+LS,155,720-LS,40,22,1,800,'#fff').svg;
  const f=fit(D.theme,820,64,34,2,800);const hf=D.hook?fit(D.hook,820,30,20,2,500):null;const ph=f.lines.length*f.size*1.1+60+(hf?hf.lines.length*hf.size*1.25+10:0);o+=`<rect x="${W/2-460}" y="250" width="920" height="${ph}" rx="${Math.min(60,ph/2)}" fill="#FBF3E4"/>`+T(f.lines,W/2,250+30+f.size*0.85,f.size,800,P,'middle',1.1)+(hf?T(hf.lines,W/2,250+30+f.lines.length*f.size*1.1+hf.size*0.6,hf.size,500,'#3A3A3A','middle',1.25):'');
  if(D.wod)o+=T(`Word of the Day: ${D.wod}`,W/2,250+ph+70,40,600,C,'middle');
  o+=D.photo?img(D.photo,190,250+ph+110,700,1120-(250+ph+110),'round'):art(190,250+ph+110,700,1120-(250+ph+110),'rgba(255,255,255,.08)','round','Add an illustration');
  o+=`<rect x="0" y="1150" width="560" height="140" fill="#8B6A3E"/>`+block(D.dateLong,30,1205,520,34,22,1,600,'#fff').svg+T(D.time,30,1255,32,600,'#fff');
  o+=`<rect x="560" y="1150" width="520" height="70" fill="#EDEDED"/><rect x="560" y="1220" width="520" height="70" fill="#F7E36A"/>`+(D.addr?block(D.venue||D.fmt||'',590,1182,480,26,16,1,700,'#111').svg+block(D.addr,590,1208,480,17,12,1,500,'#333').svg:block(D.venue||D.fmt||'',590,1197,480,28,18,1,700,'#111').svg)+block(D.contact?'WhatsApp '+D.contact:(D.url?(linkMode()?'Register at '+short(D.url).replace(/^www\./,''):'Scan the QR to register'):D.cta),590,1267,480,28,18,1,600,'#111').svg;
  o+=`<rect x="0" y="1290" width="${W}" height="60" fill="#F3F0E8"/>`+block(contactLines(D).join('     ')||(D.url?short(D.url):D.cta),W/2,1330,1000,24,16,1,600,'#333','middle').svg;
  if(D.url&&linkMode())o+=qrLink(D.url,820,960,240,'#111','#fff')+T('REGISTER',940,950,18,800,'#fff','middle');
  else if(D.url)o+=`<rect x="880" y="960" width="180" height="180" rx="14" fill="#fff"/>`+qr(D.url,890,970,160,'#000','#fff')+T('REGISTER',970,950,18,800,'#fff','middle');
  return o;};
 R.halves=D=>{const P=D.primary;let o=`<rect width="${W}" height="${H}" fill="${P}"/>`;
  o+=D.photo?img(D.photo,0,0,520,H,'rect'):art(0,0,520,H,'rgba(0,0,0,.25)','rect','Add a picture');
  o+=tiLogo(D,580,60,110,440);o+=LS?block(D.clubName.toUpperCase(),580,225,450,26,16,2,800,'#fff','start',1.1).svg:block(D.clubName.toUpperCase(),710,105,320,26,16,2,800,'#fff','start',1.1).svg;
  o+=T((D.event||((D.fmt?D.fmt+' ':'')+'MEETING')).toUpperCase(),580,330,24,700,'rgba(255,255,255,.75)');
  /* v499: the right column is laid out at decreasing sizes until it ends above the registration block (y 1120) */
  const col=(ts,hs,gap)=>{let q='',y=420;const th=block(D.theme.toUpperCase(),580,y,450,ts,Math.min(38,ts),5,800,'#fff','start',1.0);q+=th.svg;y+=th.h;
   if(D.hook){const h=block(D.hook,580,y+10,440,hs,Math.min(18,hs),4,400,'#fff','start',1.3);q+=h.svg;y+=h.h+10;}
   q+=`<rect x="580" y="${y+gap*0.33}" width="90" height="5" fill="#fff"/>`;y+=gap;
   if(D.wod){q+=T('WORD OF THE DAY',580,y,18,700,'rgba(255,255,255,.75)')+block(D.wod,580,y+42,450,36,24,1,800,'#fff').svg;y+=gap;}
   q+=T('WHEN',580,y+16,18,700,'rgba(255,255,255,.75)')+block([D.dateShort,D.time].filter(Boolean).join(' · '),580,y+50,450,26,18,1,700,'#fff').svg;y+=gap+14;
   if(D.venue||D.addr){const v=VA(D,580,y+32,450,26,700,'#fff','start','',1);q+=T('WHERE',580,y,18,700,'rgba(255,255,255,.75)')+v.svg;y+=32+v.h;}
   if(D.fee){
    const fee=fitFee(D,450,22,2,700);
    q+=T('FEE',580,y+19,18,700,'rgba(255,255,255,.75)')+drawFee(fee,580,y+30,700,'#fff','start');
    y+=30+fee.lines.length*fee.size*1.15;
   }
   return {q,y};};
  let L;for(const [ts,hs,gap] of [[76,28,90],[66,26,84],[58,24,78],[50,22,72],[44,20,66],[38,18,62]]){L=col(ts,hs,gap);if(L.y<=1120)break;}
  o+=L.q;
  o+=D.url?cta(D,580,1150,450,'#fff'):infoRows(D,580,1170,450,'#fff','#fff',{head:'INFO & REGISTRATION',headFill:'rgba(255,255,255,.75)',size:24,gap:42}).svg;return o;};
 R.question=D=>{const P=D.primary,bg='#F3F5FA';let o=`<rect width="${W}" height="${H}" fill="${bg}"/>`;
  o+=tiLogo(D,60,50,90)+block(D.clubName.toUpperCase(),170+LS,105,560-LS,30,18,1,700,'#14213D').svg;
  if(D.venue||D.addr)o+=VA(D,W-60,95,330,22,700,'#14213D','end','',1).svg;
  o+=T('“',60,330,220,800,P);const q=block(D.hook||D.theme,80,330,560,58,30,6,700,'#14213D','start',1.12);o+=q.svg;let y=330+q.h+40;
  o+=T(({'Open House':'Join our open house:','Special Event':'Join us for a special event:','Join Us':'Become a member. Join us for:','Networking Event':'Join our networking event:','Featured Session':'Join us for a featured session:'})[D.event]||'Join us for:',80,y,32,400,'#14213D');const th=block(D.theme,80,y+56,560,44,26,3,800,P,'start',1.1);o+=th.svg;y+=56+th.h+20;
  if(D.wod)o+=T(`Word of the Day: ${D.wod}`,80,y,32,400,'#14213D');
  o+=D.photo?img(D.photo,680,200,340,720,'rect'):art(680,200,340,720,P,'rect','Add a picture');
  o+=`<rect x="40" y="1000" width="600" height="190" fill="#1C3D63"/>`+block([D.dateLong,D.time?D.time+' onwards':''].filter(Boolean).join(' · '),70,1065,540,34,22,2,800,'#fff','start',1.25).svg+(D.fee?block(D.fee.toUpperCase(),340,1160,540,20,14,2,600,'#fff','middle').svg:'');
  if(D.url)o+=`<rect x="690" y="1000" width="340" height="70" fill="#7A2430"/>`+T(linkMode()?'SIGN UP HERE':'SCAN TO SIGN UP',860,1047,30,800,'#fff','middle')+(linkMode()?qrLink(D.url,690,1076,340,'#14213D','#fff'):qr(D.url,780,1076,160,'#000','#fff'));
  else o+=`<rect x="690" y="1020" width="340" height="90" fill="#7A2430"/>`+T('GUESTS WELCOME',860,1078,32,800,'#fff','middle');
  o+=block(contactLines(D).join('   ·   ')||(D.url?short(D.url):D.cta),D.url?340:W/2,1265,D.url?600:1000,22,15,1,600,'#14213D','middle').svg;
  return o;};

 /* v637: Magical-Bali signature layout. Loyal Blue gradient, official white Since-1924 wordmark, the MBTC sun and wave,
    Happy Yellow theme, photo with orange / cyan corner brackets, one information panel with icons and a Join us block.
    Text is Montserrat only (the PNG export outlines Montserrat glyphs). */
 const MB_WAVE="M25.60 59.75 L27.71 59.94 L29.79 59.96 L31.84 59.91 L33.87 59.81 L35.86 59.67 L37.83 59.48 L39.77 59.25 L41.70 59.00 L43.60 58.72 L45.49 58.41 L47.36 58.09 L49.23 57.74 L51.08 57.39 L52.93 57.03 L54.77 56.67 L56.61 56.30 L58.45 55.94 L60.29 55.58 L62.13 55.23 L63.99 54.90 L65.85 54.59 L67.73 54.29 L69.62 54.02 L71.53 53.78 L73.46 53.56 L75.41 53.39 L77.39 53.25 L79.39 53.15 L81.43 53.09 L83.50 53.09 L85.62 53.13 L87.71 53.24 L89.76 53.39 L91.79 53.60 L93.78 53.84 L95.75 54.13 L97.70 54.46 L99.63 54.81 L101.55 55.19 L103.45 55.60 L105.35 56.03 L107.23 56.48 L109.11 56.93 L110.99 57.40 L112.88 57.87 L114.76 58.34 L116.65 58.81 L118.55 59.27 L120.46 59.71 L122.39 60.14 L124.33 60.55 L126.30 60.94 L128.28 61.29 L130.29 61.61 L132.33 61.90 L134.40 62.14 L136.49 62.33 L138.63 62.48 L140.79 62.56 L143.01 62.59 L145.14 62.54 L147.24 62.41 L149.30 62.19 L151.33 61.90 L153.32 61.55 L155.29 61.13 L157.23 60.66 L159.14 60.14 L161.02 59.57 L162.89 58.98 L164.74 58.35 L166.57 57.70 L168.40 57.04 L170.21 56.36 L172.01 55.68 L173.81 55.00 L175.60 54.32 L177.40 53.66 L179.20 53.02 L181.01 52.40 L182.82 51.81 L184.65 51.26 L186.49 50.75 L188.34 50.28 L190.22 49.87 L192.12 49.52 L194.04 49.23 L195.99 49.00 L197.98 48.85 L200.01 48.79 L201.36 48.78 L202.69 48.81 L204.00 48.86 L205.29 48.94 L206.56 49.05 L207.82 49.19 L209.07 49.35 L210.30 49.53 L211.52 49.74 L212.74 49.97 L213.94 50.22 L215.14 50.50 L216.34 50.80 L217.54 51.11 L218.74 51.45 L219.94 51.81 L221.14 52.18 L222.35 52.57 L223.56 52.98 L224.79 53.40 L226.02 53.84 L227.27 54.29 L228.53 54.76 L229.80 55.24 L231.10 55.72 L232.41 56.22 L233.74 56.72 L235.10 57.22 L236.49 57.72 L237.94 58.14 L238.06 57.86 L236.75 57.12 L235.42 56.47 L234.11 55.85 L232.81 55.25 L231.53 54.67 L230.27 54.11 L229.01 53.56 L227.77 53.02 L226.54 52.50 L225.32 52.00 L224.10 51.52 L222.89 51.05 L221.68 50.60 L220.47 50.17 L219.26 49.76 L218.05 49.37 L216.84 49.00 L215.62 48.65 L214.39 48.33 L213.16 48.02 L211.92 47.74 L210.66 47.49 L209.39 47.26 L208.11 47.05 L206.81 46.88 L205.49 46.73 L204.15 46.60 L202.79 46.51 L201.41 46.45 L199.99 46.41 L197.88 46.43 L195.79 46.54 L193.74 46.72 L191.72 46.99 L189.73 47.31 L187.76 47.70 L185.83 48.15 L183.91 48.64 L182.02 49.18 L180.15 49.75 L178.29 50.35 L176.45 50.97 L174.62 51.61 L172.80 52.27 L170.99 52.92 L169.18 53.58 L167.38 54.23 L165.57 54.87 L163.76 55.48 L161.95 56.08 L160.13 56.64 L158.30 57.16 L156.46 57.65 L154.61 58.09 L152.73 58.47 L150.84 58.80 L148.92 59.06 L146.98 59.25 L145.01 59.37 L142.99 59.41 L140.88 59.38 L138.80 59.29 L136.75 59.15 L134.73 58.96 L132.74 58.72 L130.76 58.45 L128.81 58.14 L126.88 57.80 L124.97 57.43 L123.06 57.03 L121.17 56.62 L119.28 56.19 L117.39 55.74 L115.51 55.29 L113.62 54.83 L111.74 54.37 L109.84 53.92 L107.94 53.47 L106.02 53.04 L104.10 52.62 L102.15 52.22 L100.19 51.85 L98.20 51.51 L96.19 51.20 L94.15 50.93 L92.09 50.71 L89.99 50.53 L87.87 50.40 L85.70 50.33 L83.50 50.31 L81.36 50.36 L79.26 50.45 L77.20 50.60 L75.17 50.78 L73.17 51.01 L71.20 51.27 L69.26 51.56 L67.34 51.88 L65.44 52.23 L63.55 52.60 L61.69 52.98 L59.84 53.38 L57.99 53.79 L56.16 54.21 L54.33 54.63 L52.51 55.06 L50.68 55.48 L48.85 55.89 L47.01 56.30 L45.17 56.69 L43.31 57.07 L41.44 57.43 L39.55 57.77 L37.64 58.08 L35.71 58.36 L33.76 58.62 L31.77 58.85 L29.75 59.04 L27.70 59.21 L25.60 59.45Z";
 const mbIcon=(n,x,y,size,col)=>{const P={calendar:'<rect x="4" y="6" width="24" height="22" rx="3"/><path d="M4 13H28M10 3V9M22 3V9"/>',clock:'<circle cx="16" cy="16" r="12"/><path d="M16 9V16L21 19"/>',pin:'<path d="M16 29C16 29 5 19 5 12a11 11 0 0 1 22 0c0 7-11 17-11 17z"/><circle cx="16" cy="12" r="4"/>',link:'<path d="M13 19a5 5 0 0 0 7 0l5-5a5 5 0 0 0-7-7l-2 2"/><path d="M19 13a5 5 0 0 0-7 0l-5 5a5 5 0 0 0 7 7l2-2"/>',phone:'<path d="M8 4H13L15 10L12 12a15 15 0 0 0 8 8L22 17L28 19V24a3 3 0 0 1-3 3A21 21 0 0 1 5 7a3 3 0 0 1 3-3z"/>'};
  return `<g transform="translate(${x},${y}) scale(${size/32})" fill="none" stroke="${col}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${P[n]}</g>`;};
 R.mbtc=D=>{
  const NAVY='#004165',BLISS='#006094',GOLD='#F2DF74',GREY='#D3D9D8',FAIR='#F5F5F5',WHITE='#FFFFFF',s=D.s;
  const full=String(D.clubName||'Magical-Bali').trim();let n1=full,n2='';
  const tmm=full.match(/^(.*?)\s*(toastmasters.*)$/i);
  if(tmm&&tmm[1]){n1=tmm[1];n2=tmm[2].replace(/^toastmasters/i,'Toastmasters');}
  else if(!/club\s*$/i.test(full))n2='Toastmasters Club';
  const wm=typeof centralBrandAssetUrl==='function'?centralBrandAssetUrl('toastmastersPosterWordmarkReverse'):'';
  const tag=(D.tagline&&D.tagline.trim())||'100 Years of Confident Voices';
  /* the Colour picker is honoured: Club colours = the club's own colour (black for Magical-Bali), Loyal blue = Loyal Blue gradient, Maroon = True Maroon gradient, any other swatch = that colour darkened to lighter */
  const mix=(a,b,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),x=p(a),y=p(b);return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('');};
  const pid=s.v484Palette||'club';let bgTop=NAVY,bgBot=BLISS;
  if(pid==='loyal'){bgTop=NAVY;bgBot=BLISS;}
  else if(pid==='maroon'){bgTop='#3B0104';bgBot='#781327';}
  else if(/^#[0-9a-f]{6}$/i.test(D.primary||'')){bgTop=mix(D.primary,'#000000',.38);bgBot=mix(D.primary,'#FFFFFF',.10);}
  let o=`<defs><linearGradient id="mbBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bgTop}"/><stop offset="1" stop-color="${bgBot}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#mbBg)"/>`;
  /* header: club name (left), official wordmark (right), approved phrase */
  o+=block(n1,68,114,520,50,34,1,800,WHITE).svg+(n2?block(n2,68,172,520,50,34,1,800,WHITE).svg:'');
  {const f1=fit(tag,520,30,22,1,600);o+=measure(tag,f1.size,600)<=520?T(tag,68,224,f1.size,600,GREY):block(tag,68,208,520,26,18,2,600,GREY,'start',1.15).svg;}
  /* the "Toastmasters logo" picker is honoured; the default is the official white Since-1924 wordmark (the plain globe is used only when it is picked explicitly) */
  let lg=null;
  if(D.logo&&D.logo.kind!=='globe'&&D.logo.href){const r=D.logo.r||4;let w=270,h=w/r;if(h>75){h=75;w=h*r;}lg={href:D.logo.href,w,h,x:1012-w,y:114-h/2};}
  else if(s.tmLogo==='globe'&&D.ti)lg={href:D.ti,w:104,h:104,x:908,y:62};
  else if(wm)lg={href:wm,w:270,h:66.4,x:742,y:81};
  if(lg){LOGO_RECT={x:lg.x,y:lg.y,w:lg.w,h:lg.h};if(!PROBE)o+=`<image href="${lg.href}" x="${lg.x.toFixed(1)}" y="${lg.y.toFixed(1)}" width="${lg.w.toFixed(1)}" height="${lg.h.toFixed(1)}" preserveAspectRatio="xMidYMid meet"/>`;}
  /* MBTC sun and wave */
  o+=`<g transform="translate(16,231) scale(1.9)"><circle cx="44.4" cy="32.8" r="16.7" fill="#F0883A"/><path d="${MB_WAVE}" fill="#9BE6F5"/></g>`;
  /* photo with the corner brackets */
  o+=D.photo?img(D.photo,596,290,416,703,'round'):art(596,290,416,703,'rgba(255,255,255,.10)','round','Add a picture');
  o+=`<path d="M962 272H1030V338" fill="none" stroke="#5FE3F0" stroke-width="5" stroke-linecap="square"/><path d="M578 944V1011H646" fill="none" stroke="#FF8A1F" stroke-width="5" stroke-linecap="square"/>`;
  /* left column */
  o+=T((D.event||`${D.fmt?D.fmt+' ':''}meeting`).toUpperCase(),68,406,24,800,GREY);
  const th=block(D.theme,68,498,500,68,40,3,800,GOLD,'start',1.1);o+=th.svg;let y=498+th.h+30;
  if(D.hook){const hk=block(D.hook,68,y+34,480,36,22,3,400,FAIR,'start',1.3);o+=hk.svg;y+=hk.h+54;}
  if(D.wod){const lab=`Word of the Day · ${D.wod}`,f=fit(lab,360,26,18,1,700),w=Math.round(measure(f.lines[0],f.size,700))+64;
   const cy=Math.min(Math.max(y+10,830),920);o+=`<rect x="68" y="${cy}" width="${w}" height="64" rx="32" fill="${GOLD}"/>`+T(f.lines[0],68+w/2,cy+42,f.size,700,NAVY,'middle');}
  /* information panel */
  o+=`<rect x="68" y="1040" width="944" height="270" rx="24" fill="#FFFFFF" fill-opacity=".10" stroke="#FFFFFF" stroke-opacity=".22" stroke-width="2"/>`;
  const remote=/hybrid|online|zoom|virtual/i.test(`${D.fmt} ${D.venue}`),tz=remote?' WITA':'';/* the time zone is only needed when people join online */
  const timeLabel=D.time?(s.endTime?`${D.time}${tz}`:`${D.time}${tz} onwards`):'';
  if(D.dateLong)o+=mbIcon('calendar',100,1062,38,GREY)+block(D.dateLong,156,1093,450,32,22,1,800,WHITE).svg;
  if(timeLabel)o+=mbIcon('clock',100,1132,38,GREY)+block(timeLabel,156,1163,450,30,20,1,600,FAIR).svg;
  if(D.venue){const vn=block(D.venue,156,1229,450,29,18,1,600,FAIR);o+=mbIcon('pin',100,1202,38,GREY)+vn.svg;if(D.fee){const fp=D.fee.split(/\s*(?=\()/).filter(Boolean);fp.slice(0,2).forEach((t,i)=>{o+=block(t,156,1264+i*29,450,24,16,1,400,GREY).svg;});}}
  else if(D.fee)o+=block(D.fee,156,1229,450,26,15,2,400,GREY).svg;
  /* join us */
  o+=`<rect x="634" y="1068" width="2" height="214" fill="#FFFFFF" opacity=".25"/>`+T('Join us',662,1112,46,800,WHITE);
  const cv=String(s.contactValue||'').trim(),cn=(s.contactName&&s.contactName!=='Contact')?String(s.contactName).trim():'Contact',hasC=cv&&!/^club\s*#/i.test(cv);
  const hasQr=D.url&&!linkMode();
  if(hasQr)o+=qr(D.url,868,1128,120,'#000','#fff');
  else if(D.url){const lk=block(short(D.url).replace(/^www\./,''),724,1181,246,28,16,1,700,NAVY);o+=`<rect x="662" y="1138" width="326" height="66" rx="33" fill="${FAIR}"/>`+mbIcon('link',680,1155,32,NAVY)+lk.svg;}
  if(hasC){o+=mbIcon('phone',664,1232,34,GREY)+block(cn.toUpperCase(),716,1246,hasQr?140:270,21,16,1,600,GREY).svg+block(cv,716,1276,270,30,18,1,700,WHITE).svg;}
  if(!D.url&&!hasC)o+=block(D.cta,662,1170,320,30,18,3,600,WHITE,'start',1.25).svg;
  return o;};
 /* v641: STC 2025 layout, modelled on Surabaya Toastmasters Club's 2025 posters: info banner, 100-years/TI logo + club header with the club logo,
    left-aligned gold label and title, word of the day, gold date box, on-site location and price box, online (Zoom) block, round theme picture,
    host portrait with a faded first name, info and registration panel with QR, and a social media footer. Montserrat only (PNG export outlines it). */
 const stcIcon=(n,x,y,size,col,fill)=>{const P={calendar:'<rect x="4" y="6" width="22" height="20" rx="3"/><path d="M4 12H26M10 3V8M20 3V8"/><circle cx="24" cy="23" r="6" fill="none"/><path d="M24 20V23L26 25"/>',pin:'<path d="M16 29C16 29 5 19 5 12a11 11 0 0 1 22 0c0 7-11 17-11 17z"/><circle cx="16" cy="12" r="4"/>',tag:'<path d="M3 15V5a2 2 0 0 1 2-2h10l13 13-12 12z"/><circle cx="10" cy="10" r="2"/>',video:'<rect x="3" y="8" width="18" height="16" rx="3"/><path d="M21 14L29 9V23L21 18"/>',edit:'<path d="M5 27H11L27 11L21 5L5 21z"/><path d="M18 8L24 14"/>',ig:'<rect x="4" y="4" width="24" height="24" rx="7"/><circle cx="16" cy="16" r="6"/><circle cx="23" cy="9" r="1.2"/>',yt:'<rect x="2" y="7" width="28" height="19" rx="6"/><path d="M13 12L21 16.5L13 21z" fill="currentColor"/>',tt:'<path d="M18 4V20a5 5 0 1 1-5-5"/><path d="M18 4C18 8 21 11 25 11"/>'};
  return `<g transform="translate(${x},${y}) scale(${size/32})" fill="none" stroke="${col}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="color:${col}">${P[n]}</g>`;};
 R.stc2025=D=>{
  const P=D.primary,Y='#F3D886',LY='#F5CB6E',S=st(),C=(typeof window.posterCopyV501==='function'&&window.posterCopyV501(D.club,D))||{};
  const remote=/hybrid|online|zoom|virtual/i.test(`${D.fmt} ${D.venue}`),hybrid=/hybrid/i.test(D.fmt||'')||remote;
  const idr=v=>{v=String(v||'').trim();if(!v)return '';if(/^(0|free|gratis)$/i.test(v))return 'FREE';const m=v.replace(/^idr\s*/i,'');if(/^\d{1,3}([.,]?\d{3})*$/.test(m))return 'IDR '+(+m.replace(/[.,]/g,'')).toLocaleString('id-ID');return v.toUpperCase();};
  let o=`<defs><linearGradient id="stcBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".10"/><stop offset="1" stop-color="#000000" stop-opacity=".16"/></linearGradient><linearGradient id="stcGold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#E2BE5C"/><stop offset="1" stop-color="#F4DE95"/></linearGradient></defs><rect width="${W}" height="${H}" fill="${P}"/><rect width="${W}" height="${H}" fill="url(#stcBg)"/>`;
  /* info banner */
  o+=`<rect y="40" width="${W}" height="164" fill="#000" opacity="0.22"/>`;
  o+=block(C.head||'',W/2,85,960,20,15,1,800,LY,'middle').svg;const bt=block(C.text||'',W/2,115,900,18,14,2,400,'#fff','middle',1.4);o+=bt.svg;
  if(C.sessions)o+=block(C.sessions,W/2,115+bt.h+8,940,18,14,1,800,'#fff','middle').svg;
  /* header: logo, club name and number, club logo */
  o+=tiLogo(D,54,254,114);const hx=191+LS;
  const status=String((D.club&&(D.club.award||D.club.officialAward))||'').toUpperCase();
  if(D.seriesLogo)o+=`<image href="${D.seriesLogo}" x="${hx}" y="262" width="${Math.max(220,500-LS)}" height="84" preserveAspectRatio="xMinYMid meet"/>`;
  else o+=block(D.clubName.toUpperCase(),hx,304,520-LS,24,16,1,800,'#fff').svg+block(`#${D.clubNo}${status?' | '+status:(D.area?' | AREA '+D.area:'')}`,hx,332,520-LS,21,14,1,400,'#fff').svg;
  if(D.clubLogo)o+=`<image href="${D.clubLogo}" x="805" y="250" width="225" height="126" preserveAspectRatio="xMaxYMid meet"/>`;
  /* label, title, word of the day */
  o+=block(C.label||`${D.fmt?D.fmt+' ':''}regular meeting`.toUpperCase(),60,450,560,30,18,1,600,Y).svg;
  const th=block(D.theme.toUpperCase(),60,521,540,60,34,2,800,'#fff','start',1.12);o+=th.svg;const tb=521+(th.lines-1)*th.size*1.12;
  if(D.hook)o+=block(D.hook,60,tb+30,540,20,14,1,600,Y).svg;
  if(D.wod){o+=T('WORD OF THE DAY (WoD)',60,642,22,500,Y);
   const m=String(D.pron||'').match(/^\(([^)]+)\)\s*(.*)$/),pos=m?`(${m[1]})`:'',ipa=m?m[2]:String(D.pron||'');
   const wb=measure(D.wod,24,800);o+=T(D.wod,60,676,24,800,'#fff')+(pos?T(pos,Math.round(60+wb+8),676,24,400,'#fff'):'')+(ipa&&/^[\u0000-\u00ff]*$/.test(ipa)?T(ipa,60,703,22,400,'#fff'):'');}
  /* date box */
  const tz={WIB:'GMT+7',WITA:'GMT+8',WIT:'GMT+9'}[String((D.club&&D.club.publicProfile&&D.club.publicProfile.timezone)||'').toUpperCase()]||'';
  const dl=D.dateLong?D.dateLong.replace(/ (\w{3})\w* (\d{4})$/,' $1 $2').replace(/, (\d) /,', 0$1 '):'',tl=D.time?(D.time.replace(/^(\d):/,'0$1:')+(remote&&tz?` (${tz})`:'')):'';
  o+=`<rect x="54" y="750" width="470" height="96" fill="url(#stcGold)"/>`+stcIcon('calendar',72,772,42,P)+block(dl,126,792,380,31,20,1,700,P).svg+(tl?block(tl,126,830,380,29,18,1,700,P).svg:'');
  /* location and prices */
  const fm=idr(S.feeMember),fg=idr(S.feeGuest),sub=hybrid?'On-Site ':'';
  if(D.venue||D.addr){o+=stcIcon('pin',54,884,26,Y)+T(hybrid?'ON-SITE MEETING LOCATION':'MEETING LOCATION',88,904,22,500,Y)+block(D.venue,88,940,430,26,17,1,800,'#fff').svg+(D.addr?block(D.addr,88,968,430,23,15,1,400,'#fff').svg:'');}
  if(fm||fg){o+=`<rect x="86" y="990" width="332" height="62" fill="none" stroke="#fff" stroke-width="1.6"/>`+stcIcon('tag',96,1000,20,'#fff')+T([`${sub}Guest`,`${sub}Member`],122,1015,19,500,'#fff','start',1.3)+T([fg||'—',fm||'—'],408,1015,19,500,'#fff','end',1.3);}
  /* online meeting (hybrid and online) */
  if(hybrid){o+=stcIcon('video',50,1096,28,Y)+T('ONLINE MEETING VIA ZOOM',88,1112,22,500,Y)+block('Zoom Meeting ID and Password',88,1146,430,23,16,1,800,'#fff').svg+block('will be provided in the WA Group',88,1172,430,22,15,1,400,'#fff').svg;
   const fo=idr(S.feeOnline);if(fo)o+=`<rect x="86" y="1194" width="332" height="36" fill="none" stroke="#fff" stroke-width="1.6"/>`+stcIcon('tag',96,1201,20,'#fff')+T('Online All',122,1219,19,500,'#fff')+T(fo,408,1219,19,500,'#fff','end');}
  /* round theme picture, host portrait with a faded first name */
  o+=D.photo?img(D.photo,733,426,406,406,'circle'):art(733,426,406,406,'rgba(255,255,255,.12)','circle','Add a picture');
  if(D.person||D.personPhoto){const first=String((D.person||'').replace(/^(TM|DTM|TM\.)\s+/i,'').split(/\s+/)[0]||'').toUpperCase();
   if(first){let fs=92;while(fs>44&&measure(first,fs,800)>330)fs-=2;o+=`<g opacity="0.13">${T(first,738,930,fs,800,'#fff')}</g>`;}
   o+=`<circle cx="672" cy="913" r="112" fill="#000" opacity="0.10"/>`+(D.personPhoto?img(D.personPhoto,578,820,188,188,'circle'):art(578,820,188,188,'rgba(255,255,255,.14)','circle','Host photo'));
   if(D.person){const nm=D.personEdu&&D.personFrom?D.person:('TM '+D.person).replace(/^TM (TM|DTM|TM\.) /i,'$1 ');o+=block(nm,726,982,330,26,17,1,800,'#fff').svg+T((C.hostRole||D.personRole||'Toastmaster of the Meeting').toUpperCase(),726,1008,17,500,Y);}}
  /* info and registration */
  o+=`<rect x="514" y="1085" width="566" height="138" fill="#FFFFFF" opacity="0.08"/>`+stcIcon('edit',542,1110,26,Y)+T('INFO & REGISTRATION',578,1132,22,500,Y);
  const cn=String(D.contact||'').trim(),cm=cn.match(/^(.*?)(\+?\d[\d\s-]*)$/),cname=cm?cm[1].trim():cn,cnum=cm?cm[2].trim():'';
  if(cn)o+=T(cname,578,1163,21,800,'#fff')+(cnum?T(cnum,Math.round(578+measure(cname+' ',21,800)),1163,21,400,'#fff'):'');
  const web=String(C.site||D.url||'').replace(/^https?:\/\//,'').replace(/\/$/,'');if(web)o+=block(web,578,1192,370,21,13,1,400,'#fff').svg;
  if(D.url&&!linkMode())o+=`<rect x="958" y="1108" width="92" height="92" fill="#fff"/>`+qr(D.url,958,1108,92,'#000','#fff');
  /* social footer */
  if(D.ig){const h=D.ig.replace(/^@/,'').replace(/^https?:\/\/(www\.)?instagram\.com\//,'').replace(/\/$/,'');
   o+=`<rect y="1294" width="${W}" height="56" fill="#fff"/>`+T('FOLLOW US ON SOCIAL MEDIA',48,1329,21,800,P)+block('@'+h,905,1329,330,21,14,1,500,P,'end').svg+stcIcon('ig',918,1306,30,P)+stcIcon('tt',954,1306,30,P)+stcIcon('yt',990,1306,30,P);}
  return o;};
 function posterSpeakersArtV725(body,D){
  const speakers=(D.s.preparedSpeakersV725||[]).filter(row=>row.name?.trim()||row.title?.trim());
  if(!speakers.length)return body;
  const columns=speakers.length===1?1:2;
  const rowCount=Math.ceil(speakers.length/columns);
  const height=Math.min(365,108+rowCount*76);
  const scale=(H-height)/H;
  const foreground=posterLightV647(D.primary)?'#17212b':'#fff';
  const columnWidth=(W-104)/columns;
  const titleY=H-height+43;
  const rowHeight=(height-75)/rowCount;
  const font=Math.min(27,rowHeight*.39);
  const lines=speakers.map((speaker,i)=>{
   const x=52+(i%columns)*columnWidth,y=titleY+rowHeight*.75+Math.floor(i/columns)*rowHeight;
   const name=block(speaker.name||'',x,y,columnWidth-28,font,font*.72,1,800,foreground).svg;
   const title=block(speaker.title||'',x,y+(speaker.name?font*1.18:0),columnWidth-28,font*.87,font*.62,1,500,foreground).svg;
   return name+title;
  }).join('');
  return `<rect width="${W}" height="${H}" fill="${D.primary}"/><g transform="translate(${(W-W*scale)/2} 0) scale(${scale})">${body}</g>`
   +T('PREPARED SPEAKERS',52,titleY,24,800,foreground)+lines;
 }
 function svgFor(layout,D){uid=0;let body=(R[layout]||R.split)(D);if(!['fullbleed','phototop','typo'].includes(layout)&&posterLightV647(D.primary))body=posterInkV647(body,D.primary);body=posterGradV651(body,D);body=posterSpeakersArtV725(body,D);return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`;}
 function defaultLayout(club){const n=String((club&&club.name)||'').toLowerCase();if(/bali speakers/.test(n))return 'minimal';if(/trainers|bali toastmasters/.test(n))return 'field';if(/surabaya/.test(n))return 'event';if(/magical/.test(n))return 'mbtc';if(/makassar/.test(n))return 'split';if(/eagle|malang|denpasar|debat|bahasa/.test(n))return 'fullbleed';return 'phototop';}
 function current(){const s=st();if(!s.v483Layout||!R[s.v483Layout])s.v483Layout=defaultLayout(clubOf(s));/* v637: Magical-Bali moves to its signature layout once; any later choice is kept */if(!s.v637MbtcApplied&&/magical/i.test(String((clubOf(s)||{}).name||''))){s.v637MbtcApplied=true;s.v483Layout='mbtc';}return s.v483Layout;}
 window.posterSvgV483=()=>svgFor(current(),data());
 /* ---------- UI integration ---------- */
 function hideOldLook(){/* v485 fix: hide only the legacy "Pick a look" heading + style buttons, never the whole quick panel (club, meeting, title fields) */
  const q=document.getElementById('clubPosterQuickStylesV393');if(!q)return;q.style.display='none';const h=q.previousElementSibling;if(h&&h.classList.contains('poster-quick-heading-v393'))h.style.display='none';
  const sec=q.closest('.poster-quick-panel-v393');if(sec&&sec.style.display==='none')sec.style.display='';}
/* v640: which designs belong to which club (first = the club's usual one). A club with no saved design gets three generic ones. */
 const CLUB_LAYOUTS=[[/magical/i,['mbtc','split']],[/bali speakers/i,['minimal']],[/bali trainers|coaches/i,['field']],[/^bali toastmasters/i,['field','phototop','typo','banner']],[/surabaya/i,['event','stc2025']],[/denpasar|bahasa|debat/i,['pill','fullbleed']],[/eagle|malang/i,['fullbleed']],[/makassar/i,['split']],[/canggu/i,['phototop']]];
 const GENERIC_LAYOUTS=['halves','banner','phototop','minimal','datehero'];
 function layoutsForClub(club){const n=String((club&&club.name)||'');const hit=n?CLUB_LAYOUTS.find(([re])=>re.test(n)):null;if(hit)return hit[1];
  const seed=[...String((club&&club.number)||n||'x')].reduce((a,c)=>a+c.charCodeAt(0),0);return [0,1,2].map(k=>GENERIC_LAYOUTS[(seed+k)%GENERIC_LAYOUTS.length]);}
 function picker(){const panel=document.getElementById('communityPanelPoster');if(!panel)return;const old=panel.querySelector('[onclick^="posterChooseDesignV460"]');let host=document.getElementById('v483Picker');
  if(!host){if(!old)return;host=document.createElement('div');host.id='v483Picker';host.className='v483-picker';old.parentElement.parentElement.insertBefore(host,old.parentElement);old.parentElement.style.display='none';}
  const D=data(),cur=current(),mine=layoutsForClub(D.club),showAll=!!st().v640ShowAllLayouts;
  /* v640: a club sees its own designs first (plus the one currently chosen); the others wait behind "See more templates from other clubs" */
  const visible=showAll?LAYOUTS:LAYOUTS.filter(l=>mine.includes(l[0])||l[0]===cur).sort((a,b)=>{const ia=mine.indexOf(a[0]),ib=mine.indexOf(b[0]);return (ia<0?99:ia)-(ib<0?99:ib);});
  const hiddenCount=LAYOUTS.length-visible.length;
  const card=([id,name,desc,ex])=>`<button type="button" class="v483-pick ${id===cur?'active':''}" data-layout="${id}" title="${esc(desc+' · like '+ex)}"><span class="v483-thumb">${svgFor(id,D).replace('<svg ','<svg style="width:100%;height:auto;display:block" ')}</span><strong>${esc(name)}</strong><small>${esc(ex)}</small></button>`;
  host.innerHTML=visible.map(card).join('')+(showAll||hiddenCount>0?`<button type="button" class="v640-more" data-more="1">${showAll?'Show only this club’s templates':'See more templates from other clubs ('+hiddenCount+')'}</button>`:'');
  host.querySelectorAll('.v483-pick').forEach(b=>b.onclick=()=>{st().v483Layout=b.dataset.layout;try{persistLocalState?.()}catch(e){}render();});
  const more=host.querySelector('.v640-more');if(more)more.onclick=()=>{st().v640ShowAllLayouts=!st().v640ShowAllLayouts;try{persistLocalState?.()}catch(e){}render();};
  let pal=document.getElementById('v484Palette');if(!pal){pal=document.createElement('div');pal.id='v484Palette';pal.className='v484-palette';host.parentNode.insertBefore(pal,host.nextSibling);}
  const nonG=posterNonGV646(clubOf(st())),curP=st().v484Palette||(nonG?'loyal':'club'),club=data().primary;
  pal.innerHTML='<span>Colour</span>'+palsFor(clubOf(st())).map(([id,name,hex])=>`<button type="button" class="v484-sw ${id===curP?'active':''}" data-p="${id}" title="${name}"><i style="background:${PAL_GRAD[id]?`linear-gradient(180deg,${PAL_GRAD[id][0]},${PAL_GRAD[id][1]})`:(hex||club)}"></i>${name}</button>`).join('');
  pal.querySelectorAll('.v484-sw').forEach(b=>b.onclick=()=>{st().v484Palette=b.dataset.p==='club'?'':b.dataset.p;try{persistLocalState?.()}catch(e){}render();});}
 function personUpload(){const bg=document.getElementById('clubPosterBackgroundUpload');const sum=bg&&bg.closest('details')?.querySelector('summary');if(sum&&!sum.dataset.v483){sum.dataset.v483='1';const sp=sum.querySelector('span');if(sp&&/Background picture/.test(sp.textContent))sp.innerHTML='Main picture &amp; host photo <small>Optional · theme picture plus Toastmaster photo</small>';}if(!bg||document.getElementById('v483PersonUpload'))return;const lab=document.createElement('label');lab.className='v483-upload';lab.innerHTML='<span>Featured person photo <small>(Toastmaster / host, optional)</small></span><input id="v483PersonUpload" type="file" accept="image/*"><button type="button" class="btn ghost" id="v483PersonClear">Remove</button>';
  const anchor=bg.closest('.field,label,div')||bg;anchor.parentNode.insertBefore(lab,anchor.nextSibling);
  lab.querySelector('input').onchange=e=>{const f=e.target.files&&e.target.files[0];if(!f)return;const draft=st();const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,640/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);const target=window.posterMeetingV725.uploadTarget(draft);if(!target)return;target.personPhoto=c.toDataURL('image/jpeg',0.86);try{persistLocalState?.()}catch(_){}render();};im.src=r.result;};r.readAsDataURL(f);};
  lab.querySelector('#v483PersonClear').onclick=()=>{st().personPhoto='';try{persistLocalState?.()}catch(_){}render();};}
 function toneKey(s,lay){return [lay,s.clubId||'',s.v484Palette||'',String(s.backgroundImage||'').length,String(s.personPhoto||'').length,s.tmLogo||''].join('|');}
 let toneBusy=false;
 async function autoTone(){const s=st();if((s.tmLogo||'globe')==='globe'||(s.tmLogoTone&&s.tmLogoTone!=='auto')||typeof igSvgToPngBlob!=='function')return;
  const lay=current(),D=data();const key=toneKey(s,lay);s._tmToneCache=s._tmToneCache||{};if(s._tmToneCache[key]||toneBusy)return;toneBusy=true;
  try{PROBE=true;let svg;try{svg=svgFor(lay,D);}finally{PROBE=false;}const r=LOGO_RECT;const blob=await igSvgToPngBlob(svg,W,H);const bmp=await createImageBitmap(blob);const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.drawImage(bmp,0,0);
   const px=g.getImageData(Math.max(0,r.x|0),Math.max(0,r.y|0),Math.max(1,r.w|0),Math.max(1,r.h|0)).data;let L=0,n=0;for(let i=0;i<px.length;i+=4*7){L+=0.2126*px[i]+0.7152*px[i+1]+0.0722*px[i+2];n++;}
   const tone=n&&(L/n)<150?'white':'color';const ks=Object.keys(s._tmToneCache);if(ks.length>60)delete s._tmToneCache[ks[0]];s._tmToneCache[key]=tone;if(s._tmToneAuto!==tone){s._tmToneAuto=tone;try{persistLocalState?.()}catch(_){}render();}}catch(err){console.warn('v494 logo tone',err);s._tmToneCache[toneKey(s,current())]=s._tmToneCache[toneKey(s,current())]||'color';}finally{toneBusy=false;}setTimeout(autoTone,0);}
 function render(){const stage=document.getElementById('clubPosterPreview');const s=st();if(!stage||!s.clubId||!clubOf(s))return;
  stage.innerHTML=`<div class="v483-stage">${svgFor(current(),data()).replace('<svg ','<svg style="width:100%;height:auto;display:block" ')}</div>`;picker();hideOldLook();personUpload();try{window.posterTidyV485&&window.posterTidyV485();}catch(e){console.warn('v485 tidy',e);}
  setTimeout(()=>{autoTone();},0);
  const chip=document.getElementById('clubPosterMetaChip');if(chip)chip.textContent=(LAYOUTS.find(l=>l[0]===current())||[])[1]||'';
  const tf=[...document.querySelectorAll('#communityPanelPoster .poster-preview-support-card')].find(c=>/Template family/i.test(c.textContent));if(tf){const L=LAYOUTS.find(l=>l[0]===current());const kids=[...tf.children];if(kids[1])kids[1].textContent=L?L[1]:'';if(kids[2])kids[2].textContent=L?'Inspired by '+L[3]:'';}}
 window.posterRenderV483=render;
 const prevRender=window.renderPosterGenerator;
 window.renderPosterGenerator=function(){let r;try{r=prevRender&&prevRender.apply(this,arguments);}catch(e){console.warn(e);}try{render();}catch(e){console.error('Poster v483',e);}return r;};
 window.exportClubPosterPng=async function(){const s=st();if(!s.clubId){alert('Choose a club before exporting.');document.getElementById('clubPosterClub')?.focus();return;}
  try{window.posterLiveSyncV357?.(true);}catch(e){}
  try{const blob=await igSvgToPngBlob(svgFor(current(),data()),W,H);const a=document.createElement('a');const D=data();a.href=URL.createObjectURL(blob);a.download=`${D.clubName.replace(/[^A-Za-z0-9]+/g,'-')}-${s.date||'poster'}-${current()}.png`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},800);}
  catch(e){alert('Could not export poster PNG: '+(e.message||e));}};
 setTimeout(()=>{try{render();}catch(e){}},1800);
})();

/* ===== script v485-poster-panels-js ===== */
/* v485: tidy the poster generator's fine-tune panels. Only regroups/relabels existing inputs; values and handlers are untouched. */
(function(){
 const $=id=>document.getElementById(id),cell=id=>{const e=$(id);return e?e.closest('.v485-when>div, .poster-generator-fields>div, .poster-quick-grid-v393>div'):null;};
 const sub=(t,h)=>{const d=document.createElement('div');d.className='v485-sub';d.innerHTML=`<strong>${t}</strong>${h?`<small>${h}</small>`:''}`;return d;};
 const esc=v=>String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
 /* v596: fee currency (Rp / RM) and thousand separators. State keeps a plain number ("30000", "35.50"); the inputs show it grouped. */
 const feeCur=()=>{const c=db.ui?.clubPosterGenerator?.feeCurrency;return c==='MYR'||c==='USD'?c:'IDR';};/* v597: USD added */
 const feeDec=()=>feeCur()!=='IDR';/* ringgit and dollars: comma groups, up to two decimals */
 const feeNum=v=>/^[\d.,\s]+$/.test(String(v||'').trim())&&/\d/.test(String(v));
 const feeGrp=(d,sep)=>d.replace(/\B(?=(\d{3})+(?!\d))/g,sep);
 const feeNorm=v=>{v=String(v||'').trim();if(!feeNum(v))return v;if(feeDec()){const p=v.replace(/[,\s]/g,'').split('.'),int=p[0].replace(/^0+(?=\d)/,'')||'0',dec=p.slice(1).join('').slice(0,2);return int+(dec?'.'+dec:'');}return v.replace(/\D/g,'').replace(/^0+(?=\d)/,'');};
 const feeShow=v=>{v=String(v||'').trim();if(!feeNum(v))return v;if(feeDec()){const p=v.replace(/[,\s]/g,'').split('.'),int=feeGrp(p[0].replace(/^0+(?=\d)/,'')||'0',',');return p.length>1?int+'.'+p.slice(1).join('').slice(0,2):int;}return feeGrp(v.replace(/\D/g,'').replace(/^0+(?=\d)/,''),'.');};
 function feeUi(){const S=db.ui?.clubPosterGenerator,seg=$('v596FeeCur');if(!S||!seg)return;const cur=feeCur(),myr=feeDec(),sym=cur==='USD'?'$':myr?'RM':'Rp',lab=cur==='USD'?'$':sym+' ',unit=cur==='USD'?'dollars':'ringgit';
  seg.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.c===feeCur()));
  [['v487FeeMember','feeMember',myr?'e.g. Free or 35':'e.g. Free or 50.000'],['v487FeeGuest','feeGuest',myr?'e.g. 45':'e.g. 75.000']].forEach(([id,k,ph])=>{const i=$(id);if(!i)return;i.placeholder=ph;i.inputMode=myr?'decimal':'text';
   const shown=feeShow(S[k]);if(document.activeElement!==i&&i.value!==shown)i.value=shown;const box=i.closest('.v596-money'),pre=box?.querySelector('.v596-pre'),w=box?.parentElement.querySelector('.v596-warn');
   const num=feeNum(S[k])?+feeNorm(S[k]):NaN;if(pre){pre.textContent=sym;pre.style.visibility=!S[k]||feeNum(S[k])?'visible':'hidden';}
   if(w)w.textContent=!myr&&num>0&&num<1000?`Rp ${feeShow(S[k])} looks too low for rupiah. Did you mean RM or $?`:myr&&num>=1000?`${lab}${feeShow(S[k])} looks too high for ${unit}. Did you mean Rp?`:'';});
  const h=$('clubPosterFee')?.closest('div')?.querySelector('.v485-hint');if(h)h.textContent=myr?`Type “Free” or a number (35 → ${lab}35). Poster shows e.g. “Members free · Guests ${lab}35”.`:'Type “Free” or a number (50000 → IDR 50K). Poster shows e.g. “Members free · Guests IDR 75K”.';}
 /* v598: live summary of date/time, meeting-length shortcuts and format shortcuts. The original inputs stay the source of truth. */
 const t12s=v=>{const m=String(v||'').match(/^(\d{1,2}):(\d{2})/);if(!m)return null;const h=+m[1];return {txt:`${h%12||12}:${m[2]}`,ap:h<12?'AM':'PM',min:h*60+ +m[2]};};
 function whenUi(){const out=$('v598WhenSum');if(!out)return;const d=$('clubPosterDate')?.value,a=t12s($('clubPosterTime')?.value),b=t12s($('clubPosterEndTime')?.value),parts=[];
  if(d){const dt=new Date(d+'T12:00:00');if(!isNaN(dt))parts.push(dt.toLocaleDateString('en-GB',{weekday:'long'})+', '+dt.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}));}
  if(a)parts.push(b?(a.ap===b.ap?`${a.txt} – ${b.txt} ${b.ap}`:`${a.txt} ${a.ap} – ${b.txt} ${b.ap}`):`${a.txt} ${a.ap}`);
  const dur=a&&b?b.min-a.min:0;if(dur>0)parts.push(dur<60?`${dur} min`:dur%60?`${Math.floor(dur/60)} h ${dur%60} min`:`${dur/60} h`);
  const bad=!!(a&&b&&dur<=0);out.textContent=bad?'End time is not after the start time.':parts.length?parts.join('  ·  '):'Pick a date and start time. End time is optional.';out.classList.toggle('warn',bad);out.classList.toggle('empty',!bad&&!parts.length);
  document.querySelectorAll('#v598Dur button').forEach(x=>{x.disabled=!a;x.classList.toggle('on',!!a&&dur===+x.dataset.m);});
  const fv=String($('clubPosterFormatLabel')?.value||'').toLowerCase();document.querySelectorAll('#v598Fmt button').forEach(x=>{const on=new RegExp(x.dataset.re).test(fv);x.classList.toggle('on',on);x.setAttribute('aria-pressed',on);});}
 const relabel=(id,label,ph,hint)=>{const c=cell(id);if(!c)return;const l=c.querySelector('label');if(l&&label)l.textContent=label;const i=$(id);if(ph!=null)i.placeholder=ph;if(hint&&!c.querySelector('.v485-hint')){const h=document.createElement('small');h.className='v485-hint';h.textContent=hint;c.appendChild(h);}};
 function meetingDetails(){const f=$('clubPosterDate')?.closest('.poster-generator-fields');if(!f||f.dataset.v485)return;f.dataset.v485='1';
  const when=document.createElement('div');when.className='v485-when';['clubPosterDate','clubPosterTime','clubPosterEndTime'].forEach(id=>{const c=cell(id);if(c)when.appendChild(c);});
  const add=(...ids)=>ids.forEach(id=>{const c=cell(id);if(c)f.appendChild(c);});
  f.appendChild(sub('When'));f.appendChild(when);
  {const row=document.createElement('div');row.className='v598-whenrow';row.innerHTML='<span id="v598WhenSum" class="v598-sum" aria-live="polite"></span><span id="v598Dur" class="v598-chips" role="group" aria-label="Meeting length"><em>Length</em><button type="button" data-m="90">1½ h</button><button type="button" data-m="120">2 h</button><button type="button" data-m="150">2½ h</button></span>';when.appendChild(row);
   row.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{const a=t12s($('clubPosterTime')?.value),e=$('clubPosterEndTime');if(!a||!e)return;const t=(a.min+ +b.dataset.m)%1440;e.value=String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');e.dispatchEvent(new Event('change',{bubbles:true}));whenUi();}));
   ['clubPosterDate','clubPosterTime','clubPosterEndTime'].forEach(id=>{const i=$(id);if(i){i.addEventListener('input',whenUi);i.addEventListener('change',whenUi);}});}
  f.appendChild(sub('Where'));add('clubPosterFormatLabel','clubPosterVenue');cell('clubPosterVenue')?.classList.remove('span-2');
  {const c=cell('clubPosterFormatLabel'),i=$('clubPosterFormatLabel');if(c&&i){const ch=document.createElement('div');ch.id='v598Fmt';ch.className='v598-chips';ch.setAttribute('role','group');ch.setAttribute('aria-label','Meeting format');
    ch.innerHTML='<button type="button" data-v="In-person" data-re="in.?person|onsite|offline">In-person</button><button type="button" data-v="Online" data-re="online|zoom|virtual">Online</button><button type="button" data-v="Hybrid" data-re="hybrid">Hybrid</button>';c.appendChild(ch);
    ch.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{i.value=b.dataset.v;i.dispatchEvent(new Event('input',{bubbles:true}));whenUi();}));i.addEventListener('input',whenUi);}}
  setTimeout(whenUi,0);
  add('clubPosterLocationNote');cell('clubPosterLocationNote')?.classList.add('span-2');
  {const fs=sub('Fee','Online meetings show “Free” unless hybrid'),seg=document.createElement('span');seg.id='v596FeeCur';seg.className='v596-cur';seg.setAttribute('role','group');seg.setAttribute('aria-label','Fee currency');
   seg.innerHTML='<button type="button" data-c="IDR" title="Indonesian rupiah">Rp</button><button type="button" data-c="MYR" title="Malaysian ringgit">RM</button><button type="button" data-c="USD" title="US dollar">$</button>';fs.insertBefore(seg,fs.querySelector('small'));f.appendChild(fs);
   seg.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{const S=db.ui?.clubPosterGenerator;if(!S||feeCur()===b.dataset.c)return;S.feeCurrency=b.dataset.c;['feeMember','feeGuest'].forEach(k=>{S[k]=feeNorm(S[k]);});feeUi();try{persistLocalState?.()}catch(_){}try{feeSave();}catch(_){}try{posterRenderV483();}catch(_){}}));}
  const mk=(id,label,ph,key)=>{const d=document.createElement('div');d.innerHTML=`<label>${label}</label><div class="v596-money"><span class="v596-pre">Rp</span><input id="${id}" placeholder="${ph}" autocomplete="off"></div><small class="v485-hint v596-warn"></small>`;const i=d.querySelector('input');const st=()=>db.ui.clubPosterGenerator;i.value=feeShow(st()?.[key]);
   i.addEventListener('input',()=>{const S=st();if(!S)return;const raw=i.value;
    if(feeNum(raw)){/* regroup while typing and keep the caret after the same digit */const sig=feeDec()?/[\d.]/:/\d/,n=Array.from(raw.slice(0,i.selectionStart||0)).filter(c=>sig.test(c)).length,out=feeShow(raw);
     if(out!==raw){i.value=out;let p=0,c=0;while(p<out.length&&c<n){if(sig.test(out[p]))c++;p++;}try{i.setSelectionRange(p,p);}catch(_){}}}
    S[key]=feeNorm(i.value);feeUi();try{persistLocalState?.()}catch(_){}try{posterRenderV483();}catch(_){}});
   i.addEventListener('blur',()=>{const S=st();if(S)i.value=feeShow(S[key]);});f.appendChild(d);};
  mk('v487FeeMember','Members','e.g. Free or 50000','feeMember');mk('v487FeeGuest','Guests / non-members','e.g. 75000','feeGuest');add('clubPosterFee');cell('clubPosterFee')?.classList.add('span-2');setTimeout(feeUi,0);
  const fm=document.createElement('div');fm.className='span-2 v488-feemem';fm.innerHTML='<label class="v488-remember"><input type="checkbox" id="v488FeeRemember" checked> Remember this fee for the club’s next posters</label><small id="v488FeeStatus" class="v485-hint"></small>';f.appendChild(fm);
  f.appendChild(sub('Word of the Day','The word itself is set above'));add('clubPosterPronunciation','clubPosterDefinition');cell('clubPosterPronunciation')?.classList.add('span-2');
  f.appendChild(sub('Extras','Shown only when filled'));add('clubPosterMeetingNumber','clubPosterDressCode');
  ['clubPosterBadgeText','clubPosterDescription','clubPosterFooter'].forEach(id=>{const c=cell(id);if(c){c.classList.add('v485-hidden');f.appendChild(c);}});
  relabel('clubPosterEndTime','End time');relabel('clubPosterFormatLabel','Format','In-person / Online / Hybrid');relabel('clubPosterVenue','Venue / platform','Venue name or Zoom');
  relabel('clubPosterPronunciation','Pronunciation','e.g. /ɔːˈθɒr.ə.ti/');relabel('clubPosterDefinition','Meaning','Short definition, one or two lines');
  relabel('clubPosterMeetingNumber','Meeting #','e.g. 245');relabel('clubPosterFee','Fee note (optional)','e.g. incl. dinner · or minimum spend at the café','Type “Free” or a number (50000 → IDR 50K). Poster shows e.g. “Members free · Guests IDR 75K”.');relabel('clubPosterLocationNote','Address / area','e.g. Jl. Raya Uluwatu 70, Jimbaran','Shown smaller under the venue on the poster.');const ll0=cell('clubPosterLocationNote')?.querySelector('label');if(ll0)ll0.style.display='';relabel('clubPosterDressCode','Dress code','e.g. Smart casual');
  const d=$('clubPosterDefinition');if(d)d.rows=2;
  const sm=f.closest('details')?.querySelector('summary small');if(sm)sm.textContent='When, where, Word of the Day and extras';}
 function design(){const f=$('clubPosterKind')?.closest('.poster-generator-fields');if(!f||f.dataset.v485)return;f.dataset.v485='1';
  ['clubPosterFamily','clubPosterPreset','clubPosterLogo','clubPosterFamilyDescription'].forEach(id=>cell(id)?.classList.add('v485-hidden'));
  const r=$('clubPosterRatio45')?.closest('.poster-generator-fields>div');if(r)r.classList.add('v485-hidden');
  relabel('clubPosterKind','Poster purpose');cell('clubPosterKind')?.classList.add('span-2');
  const n=document.createElement('p');n.className='v485-note';n.innerHTML='Purpose sets the small label above the title (e.g. <b>Open House</b>, <b>Special Event</b>). Layout and colour are picked under <b>Pick a layout</b>. Every poster exports at <b>1080 × 1350</b> (Instagram portrait) with the official Toastmasters globe.';
  f.insertBefore(n,cell('clubPosterKind').nextSibling);
  const det=f.closest('details');const st=det?.querySelector('summary strong'),sm=det?.querySelector('summary small');if(st)st.textContent='Poster purpose';if(sm)sm.textContent='Meeting, open house, special event…';}
 function people(){const f=$('clubPosterSpeakerName')?.closest('.poster-generator-fields');if(!f||f.dataset.v485)return;f.dataset.v485='1';
  const add=(...ids)=>ids.forEach(id=>{const c=cell(id);if(c)f.appendChild(c);});
  f.appendChild(sub('Featured person','Usually the TOM; the Educational speaker when there is one'));add('clubPosterSpeakerName','clubPosterSpeakerRole');

  const b=cell('clubPosterSecondaryBrandLine');if(b){b.classList.add('v485-hidden');f.appendChild(b);}
  relabel('clubPosterSpeakerName','Name','Filled from the Agenda');
  const rc=cell('clubPosterSpeakerRole'),ri=$('clubPosterSpeakerRole');if(rc&&ri&&!$('v487Feature')){ri.style.display='none';const l=rc.querySelector('label');if(l)l.textContent='Who';
   const sel=document.createElement('select');sel.id='v487Feature';sel.className='app-standard-select';sel.innerHTML='<option value="tom">Toastmaster of the Meeting</option><option value="edu">Educational Speaker</option>';rc.appendChild(sel);
   sel.addEventListener('change',()=>{const S=db.ui.clubPosterGenerator;if(!S)return;S.v487Feature=sel.value;const n=$('clubPosterSpeakerName');const name=sel.value==='edu'?S.v487Edu:S.v487Tom;if(name&&n){n.value=name;n.dispatchEvent(new Event('input',{bubbles:true}));}ri.value=sel.value==='edu'?'Educational Speaker':'Toastmaster of the Meeting';ri.dispatchEvent(new Event('input',{bubbles:true}));});}
  relabel('clubPosterContactName','Contact person','e.g. Sam');relabel('clubPosterContactValue','WhatsApp number','+62 812 …');relabel('clubPosterInstagram','Instagram','@yourclub');

  const sm=f.closest('details')?.querySelector('summary small');if(sm)sm.textContent='Toastmaster of the Meeting or Educational speaker';const st2=f.closest('details')?.querySelector('summary strong');if(st2)st2.textContent='Featured person';}
 function featureSync(){const S=db.ui?.clubPosterGenerator;if(!S)return;const sel=$('v487Feature'),ri=$('clubPosterSpeakerRole');
  const r=String(S.speakerRole||'');if(S.speakerName&&!/toastmaster of the meeting|educat/i.test(r)){const edu=/education/i.test(r);S.speakerRole=edu?'Educational Speaker':'Toastmaster of the Meeting';if(!edu&&S.v487Tom)S.speakerName=S.v487Tom;if(ri)ri.value=S.speakerRole;const n=$('clubPosterSpeakerName');if(n)n.value=S.speakerName;}
  if(sel)sel.value=/educat/i.test(S.speakerRole||'')?'edu':'tom';[['v487FeeMember','feeMember'],['v487FeeGuest','feeGuest']].forEach(([id,k])=>{const i=$(id);if(i&&document.activeElement!==i&&i.value!==feeShow(S[k]))i.value=feeShow(S[k]);});feeUi();whenUi();}
 function addrClean(){const S=db.ui?.clubPosterGenerator,i=$('clubPosterLocationNote');if(!S||!i||document.activeElement===i)return;const v=String(S.venue||'').trim(),n=String(S.locationNote||'').trim();
  if(v&&n.toLowerCase().startsWith(v.toLowerCase())){const a=n.slice(v.length).replace(/^[\s·,\-–|]+/,'').replace(/,?\s*Indonesia\s*$/i,'').trim();S.locationNote=a;i.value=a;}}
 /* v488: fee memory per club and per venue. Clubs mostly keep the same fee from meeting to meeting;
    it changes with a different venue or a policy change. Stored in db.ui.posterFeeMemoryV488 (included in backups):
    {clubId: {club: {feeMember, feeGuest, fee}, venues: {venueKey: {...}}, updated}}. Restored only when the club, meeting or venue changes. */
 const FEEK=['feeCurrency','feeMember','feeGuest','fee'],/* v596: currency first, so restored amounts are shown in it */FEEI={feeMember:'v487FeeMember',feeGuest:'v487FeeGuest',fee:'clubPosterFee'};
 const FMEM=()=>{db.ui=db.ui||{};const m=db.ui.posterFeeMemoryV488=db.ui.posterFeeMemoryV488||{};
  const old=db.ui.posterClubContactV485||{};Object.keys(old).forEach(c=>{const e=old[c];if(e&&(e.feeMember||e.feeGuest)&&!m[c]){m[c]={club:{feeMember:e.feeMember||'',feeGuest:e.feeGuest||'',fee:''},venues:{}};}if(e){delete e.feeMember;delete e.feeGuest;}});return m;};
 const vkey=v=>String(v||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const clubName=()=>{const S=db.ui?.clubPosterGenerator;const c=(db.clubs||[]).find(c=>c.id===S?.clubId||('c'+c.number)===S?.clubId);return c?c.name:'this club';};
 function feeSave(){const S=db.ui?.clubPosterGenerator;if(!S||!S.clubId)return;if($('v488FeeRemember')&&!$('v488FeeRemember').checked)return;const m=FMEM(),e=m[S.clubId]=m[S.clubId]||{club:{},venues:{}};const val={};FEEK.forEach(k=>val[k]=String(S[k]||'').trim());
  e.club=val;const vk=vkey(S.venue);if(vk)e.venues[vk]=Object.assign({},val,{venue:String(S.venue||'').trim()});e.updated=new Date().toISOString().slice(0,10);try{persistLocalState?.()}catch(_){}feeStatus();}
 function feeStatus(){const st=$('v488FeeStatus');const S=db.ui?.clubPosterGenerator;if(!st||!S)return;const e=FMEM()[S.clubId];const vk=vkey(S.venue);
  st.textContent=!e?'First poster for '+clubName()+': type the fee once and it will be filled in next time.':(e.venues&&e.venues[vk]?`Remembered for ${clubName()} at ${S.venue}${e.updated?' · last saved '+(typeof prettyDate==='function'?prettyDate(e.updated):e.updated):''}. Change it here if the policy changed.`:`New venue: using ${clubName()}’s usual fee. Edit it and it will be remembered for ${S.venue||'this venue'}.`);}
 function feeMemory(){const S=db.ui?.clubPosterGenerator;if(!S)return;
  FEEK.forEach(k=>{const i=$(FEEI[k]);if(i&&!i.dataset.v488){i.dataset.v488='1';i.addEventListener('input',()=>setTimeout(feeSave,0));}});
  const cb=$('v488FeeRemember');if(cb&&!cb.dataset.v488){cb.dataset.v488='1';cb.addEventListener('change',()=>{if(cb.checked)feeSave();feeStatus();});}
  const key=S.clubId+'|'+(S.meetingRecordId||'')+'|'+vkey(S.venue);if(S.v488FeeKey===key){feeStatus();return;}const prevClub=String(S.v488FeeKey||window.__v488LastClub||'').split('|')[0];S.v488FeeKey=key;window.__v488LastClub=key;
  if(S.clubId&&!FMEM()[S.clubId]&&prevClub&&prevClub!==S.clubId){['feeMember','feeGuest'].forEach(k=>{S[k]='';const i=$(FEEI[k]);if(i)i.value='';});setTimeout(()=>{try{posterRenderV483();}catch(_){}},0);}
  const e=S.clubId&&FMEM()[S.clubId];if(e){const src=(e.venues&&e.venues[vkey(S.venue)])||e.club||{};let ch=false;
   FEEK.forEach(k=>{if(k==='fee'&&String(S.fee||'').trim()&&!src.fee)return;/* meeting-specific note from the Agenda wins */const v=src[k]||'';if(String(S[k]||'')!==v){S[k]=v;const i=$(FEEI[k]);if(i)i.value=k==='fee'?v:feeShow(v);ch=true;}});
   if(ch)setTimeout(()=>{try{posterRenderV483();}catch(_){}},0);}
  if(cb)cb.checked=true;feeStatus();}
 function contactFix(){addrClean();feeMemory();const v=$('clubPosterContactValue');if(v&&/^club\s*#/i.test(v.value.trim())){v.value='';const s=db.ui?.clubPosterGenerator;if(s)s.contactValue='';}
  const n=$('clubPosterContactName');if(n&&n.value.trim()==='Contact'){n.value='';const s=db.ui?.clubPosterGenerator;if(s)s.contactName='';}}
 function saved(){const th=$('clubPosterLoadedTheme');if(th){const raw=th.dataset.v485src&&th.querySelector('.v485-t')?th.dataset.v485src:th.textContent.trim();
   const m=raw.match(/^(.{2,}?)\s*[:：]\s*(.+)$/);th.dataset.v485src=raw;const card=th.parentElement;card.classList.add('v485-theme');
   const t=m?m[1]:raw,sb=m?m[2]:'';const html=`<span class="v485-t">${esc(t)}</span>${sb?`<span class="v485-s">${esc(sb)}</span>`:''}`;if(th.innerHTML!==html)th.innerHTML=html;}
  const tm=$('posterMeetingTeamV460');if(tm){tm.classList.add('v485-team');tm.querySelectorAll(':scope>div>strong').forEach(s=>{if(s.querySelector('em'))return;const m=s.textContent.match(/^([^(]+?)\s*\((.+)\)\s*$/);if(m)s.innerHTML=`${esc(m[1])}<em>${esc(m[2])}</em>`;});}}
 function actions(){const a=document.querySelector('#communityPanelPoster .poster-generator-actions');if(!a||a.dataset.v485)return;a.dataset.v485='1';a.classList.add('v485-actions');
  [...a.querySelectorAll('button')].forEach(b=>{const t=b.textContent;if(/Refresh Poster/i.test(t)){b.classList.add('v485-gone');b.style.setProperty('display','none','important');}else if(/Download/i.test(t)){b.classList.remove('ghost');b.classList.add('primary','v485-primary');b.textContent='Download poster PNG';a.prepend(b);}});
  const note=a.parentElement.querySelector('.ig-source-note');if(note)note.innerHTML='<strong>Tip:</strong> the preview updates one second after you stop typing. Registration links are never guessed; paste your own.';}
 function titleSplit(){const t=$('clubPosterTitle'),u=$('clubPosterSubtitle');if(!t||!u)return;
  if(!t.dataset.v485){t.dataset.v485='1';relabel('clubPosterTitle','Title','e.g. One Day as a President');relabel('clubPosterSubtitle','Subtitle','e.g. If you were President for one day, what would you do?','Shown smaller under the title. Typing "Title: subtitle" in the title box splits it automatically.');
   t.addEventListener('change',event=>{const m=t.value.match(/^(.{2,}?)\s*[:：]\s*(.+)$/);if(m&&!u.value.trim()){t.value=m[1].trim();u.value=m[2].trim();window.posterGeneratorFieldChanged&&posterGeneratorFieldChanged(event);}});
   const n=$('posterThemeReadV460');if(n)n.classList.add('v485-hidden');}
  /* Agenda themes that arrive unsplit are split once here as well */
  const m=t.value.match(/^(.{2,}?)\s*[:：]\s*(.+)$/);if(m&&!u.value.trim()&&document.activeElement!==t){t.value=m[1].trim();u.value=m[2].trim();const s=db.ui?.clubPosterGenerator;if(s){s.title=t.value;s.subtitle=u.value;}}}
 /* Registration + contact: the part that makes a poster different from the agenda. Moved up beside the content,
    and remembered per club (db.ui.posterClubContactV485) because clubs reuse the same link and numbers. */
 const MEM=()=>{db.ui=db.ui||{};return db.ui.posterClubContactV485=db.ui.posterClubContactV485||{};};
 const FIELDS=[['clubPosterRegisterUrl','registerUrl'],['clubPosterContactName','contactName'],['clubPosterContactValue','contactValue'],['clubPosterInstagram','instagram']];
 function contactBlock(){const reg=cell('clubPosterRegisterUrl');if(!reg)return;const grid=reg.parentElement;
  if(!grid.dataset.v485){grid.dataset.v485='1';
   const h=sub('Registration & contact','Fill whatever your club uses');grid.insertBefore(h,reg);
   let after=reg;['clubPosterContactName','clubPosterContactValue','clubPosterInstagram'].forEach(id=>{const c=cell(id);if(c){c.classList.remove('span-2');grid.insertBefore(c,after.nextSibling);after=c;}});
   cell('clubPosterInstagram')?.classList.add('span-2');const cta=cell('clubPosterCta');if(cta){grid.insertBefore(cta,after.nextSibling);}
   const w=cell('clubPosterWordOfDay');if(w)grid.insertBefore(w,h);
   relabel('clubPosterRegisterUrl','Registration link (optional)','Only if your club uses a sign-up form','Leave empty if guests just come along: WhatsApp / Instagram are shown instead. When filled, it becomes the main call to action, as a QR code or as link text. Saved per club.');
   relabel('clubPosterContactName','WhatsApp contact','Name, e.g. Sam');relabel('clubPosterContactValue','WhatsApp number','+62 812 …');relabel('clubPosterInstagram','Instagram / social','@yourclub');relabel('clubPosterCta','Call to action','Guests welcome · Just come along');
   const tag=reg.querySelector('.poster-manual-tag-v355');if(tag)tag.remove();
  }
  FIELDS.forEach(([id,key])=>{const i=$(id);if(i&&!i.dataset.v485mem){i.dataset.v485mem='1';i.addEventListener('input',()=>{const st=db.ui?.clubPosterGenerator;if(!st||!st.clubId)return;const m=MEM(),e=m[st.clubId]=m[st.clubId]||{};e[key]=i.value.trim();});}});
  const st=db.ui?.clubPosterGenerator;if(!st||!st.clubId)return;const e=MEM()[st.clubId];if(!e)return;let ch=false;
  FIELDS.forEach(([id,key])=>{if(e[key]==null)return;const i=$(id);if(i&&document.activeElement!==i&&String(st[key]||'')!==e[key]){st[key]=e[key];i.value=e[key];ch=true;}});
  if(ch)setTimeout(()=>{try{window.posterRenderV483&&posterRenderV483();}catch(_){}},0);}
 function supportCards(){const c=[...document.querySelectorAll('#communityPanelPoster .poster-preview-support-card')].find(x=>/Data coverage/i.test(x.textContent));const sm=c&&c.querySelector('small');if(sm&&!/edit any/.test(sm.textContent))sm.textContent='Core = date, time, venue, theme… You can edit any loaded value.';}
 window.posterTidyV485=function(){meetingDetails();design();people();contactBlock();titleSplit();supportCards();featureSync();contactFix();saved();actions();};
 const obs=()=>{const th=$('clubPosterLoadedTheme');if(!th||th.dataset.v485obs)return;th.dataset.v485obs='1';new MutationObserver(()=>{if(!th.querySelector('.v485-t'))saved();}).observe(th,{childList:true,characterData:true,subtree:true});const tm=$('posterMeetingTeamV460');if(tm)new MutationObserver(()=>saved()).observe(tm,{childList:true});};
 setTimeout(()=>{try{window.posterTidyV485();obs();}catch(e){console.warn(e);}},2000);
})();

/* ===== script v504-poster-history ===== */
/* v504: meeting history taken from the clubs' published posters, added once to db.database.meetingAgendaRecords.
   Existing meetings (same id = agenda-<club>-<date>) are never overwritten: only empty fields are filled in. */
(function(){
 const H=[
  /* Surabaya Toastmasters Club */
  {club:'00692744',date:'2026-09-16',start:'6:45 PM',theme:'Less Scrolling, More Living',wod:['Immersion','(Noun) /ɪˈmɜːrʒən/'],tom:'Cindy',venue:'Mahameru Restaurant',mode:'Hybrid',fee:'',dress:'Business Casual'},
  {club:'00692744',date:'2026-10-21',start:'6:45 PM',theme:"They Can't Hurt You",wod:['Unbothered','(Adjective)'],tom:'William',venue:'Mahameru Restaurant',mode:'Hybrid',fee:'',dress:'Business Casual'},
  {club:'00692744',date:'2026-10-31',start:'4:00 PM',end:'6:00 PM',theme:'Hype vs Habit: Your new idea, your new diet, your new routine. Is it excitement or commitment?',host:'Chris',venue:'Mooi Ondomohen Food Court, Ciputra World Mall Surabaya',mode:'In-person',fee:'',dress:'Business Casual',series:'stc-networking-meeting',kind:'SATURNET networking event'},
  {club:'00692744',date:'2026-11-04',start:'6:45 PM',theme:'Beyond the Echo Chamber',wod:['Open-minded','(Adjective) /ˌəʊ.pənˈmaɪn.dɪd/'],tom:'Arief',venue:'Mahameru Restaurant',mode:'Hybrid',fee:'',dress:'Business Casual'},
  /* Bali Speakers Club */
  {club:'28680376',date:'2026-05-12',start:'7:15 PM',end:'9:15 PM',theme:'marriage versus money: what gen Z really wants',wod:['commitment'],venue:'70 Fahrenheit Koffie',fee:'recommended order 50k per pax'},
  {club:'28680376',date:'2026-05-26',start:'7:15 PM',end:'9:15 PM',theme:'when hustle becomes harm: how much work is too much?',wod:['burnout'],venue:'70 Fahrenheit Koffie',fee:'recommended order 50k per pax'},
  {club:'28680376',date:'2026-06-09',start:'7:15 PM',end:'9:15 PM',theme:'will AI replace me?: job security or corporate priorities',wod:['automate'],venue:'70 Fahrenheit Koffie',fee:'recommended order 50k per pax'},
  {club:'28680376',date:'2026-06-23',start:'7:15 PM',end:'9:15 PM',theme:"a new Toastmasters family: we're just officially chartered!",venue:'70 Fahrenheit Koffie',fee:'recommended order 50k per pax',kind:'Special meeting: ice breaker galore, Pathways introduction, welcome and celebration'},
  {club:'28680376',date:'2026-07-14',start:'7:15 PM',end:'9:15 PM',theme:'AI, influencer & fake lifestyles: can you still trust what you see online',wod:['discern'],venue:'70 Fahrenheit Koffie',fee:'recommended order 50k per pax'},
  /* Bali Toastmasters Club */
  {club:'00763437',date:'2025-10-10',start:'7:00 PM',theme:'Growing Together',edu:['Dina Kusuma, DTM','Impromptu Speaking and Quick Thinking'],venue:'ZodiacXII'},
  {club:'00763437',date:'2025-10-24',start:'7:00 PM',theme:'Turning Fear into Fuel',wod:['Courageous'],edu:['Alex Rivera Yang','The Power of Silence: Deliver your message effectively with less words'],venue:'ZodiacXII'},
  {club:'00763437',date:'2026-04-24',start:'7:00 PM',theme:'Retro Vibe',wod:['Nostalgia'],tom:'Alex Rivera',venue:'ZodiacXII'}
 ];
 const norm=v=>String(v||'').replace(/^0+/,'');
 function run(){if(typeof agendaStore!=='function'||typeof db==='undefined'||!db||!db.clubs)return false;try{if(typeof DURABLE_STORAGE!=='undefined'&&!DURABLE_STORAGE.ready)return false;}catch(_){}if(window.__HELLO_DIVISION_G_LOAD_STATUS__&&window.__HELLO_DIVISION_G_LOAD_STATUS__.unresolved)return true;db.ui=db.ui||{};if(db.ui.posterHistoryV504)return true;
  const store=agendaStore();let added=0,filled=0;const now=new Date().toISOString();
  H.forEach(h=>{const club=(db.clubs||[]).find(c=>norm(c.number)===norm(h.club));const num=club?club.number:h.club,id=`agenda-${num}-${h.date}`;
   const rec={id,clubNumber:num,clubName:club?club.name:'',area:club?club.area:'',meetingDate:h.date,startTime:h.start,endTime:h.end||'',venue:h.venue||'',mode:h.mode||'',
    theme:h.theme,wordOfDay:{word:(h.wod||[])[0]||'',pronunciation:(h.wod||[])[1]||'',definition:''},roles:{tom:h.tom||h.host||''},speakers:[],
    education:h.edu?{speaker:h.edu[0],title:h.edu[1]}:null,template:h.edu?'edu2':'regular1',posterHints:{fee:h.fee||'',dressCode:h.dress||''},
    source:{type:'poster-history',importedAt:now,note:h.kind||'Taken from the club\'s published poster'}};if(h.series)rec.meetingSeriesV500=h.series;
   const ex=store.find(r=>r.id===id);
   if(!ex){store.push(rec);added++;return;}
   /* fill only what is empty */
   const fill=(o,n)=>{Object.keys(n).forEach(k=>{const v=n[k];if(v&&typeof v==='object'&&!Array.isArray(v)){o[k]=o[k]&&typeof o[k]==='object'?o[k]:{};fill(o[k],v);}else if((o[k]==null||o[k]==='')&&v!==''&&v!=null){o[k]=v;filled++;}});};
   fill(ex,{theme:rec.theme,venue:rec.venue,startTime:rec.startTime,endTime:rec.endTime,mode:rec.mode,wordOfDay:rec.wordOfDay,roles:rec.roles,posterHints:rec.posterHints});if(!ex.education&&rec.education){ex.education=rec.education;filled++;}if(h.series&&!ex.meetingSeriesV500)ex.meetingSeriesV500=h.series;});
  db.ui.posterHistoryV504={at:now,added,filled};try{persistLocalState?.()}catch(_){}console.info('v504 poster history: added',added,'filled',filled);return true;}
 let tries=0;const tick=()=>{let ok=false;try{ok=run();}catch(e){console.warn('v504 history',e);ok=true;}if(!ok&&tries++<120)setTimeout(tick,500);};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(tick,800));else setTimeout(tick,800);
})();

/* ===== script v513-poster-purpose ===== */
/* v513: choosing "Speaker / Featured Session" makes the education speaker the featured person. */
(function(){const base=window.posterTidyV485;if(typeof base!=='function')return;
 window.posterTidyV485=function(){const s=db.ui&&db.ui.clubPosterGenerator;
  if(s&&s.kind!==s._v513Kind){const first=s._v513Kind===undefined;s._v513Kind=s.kind;
   if(!first&&s.kind==='speaker'&&s.v487Edu){s.v487Feature='edu';s.speakerName=s.v487Edu;s.speakerRole='Educational Speaker';const f=document.getElementById('v487Feature');if(f)f.value='edu';setTimeout(()=>{try{posterRenderV483();}catch(_){}},0);}}
  return base.apply(this,arguments);};})();

/* ===== function refreshPosterEditor ===== */
function refreshPosterEditor(){
  const s=db.ui?.clubPosterGenerator;
  const visible=!!s?.meetingRecordId&&!s.meetingRecordId.startsWith('schedule:');
  editor.hidden=!visible;
  if(!visible)return;
  const list=poster.changes();
  byId('v725PosterNotice').hidden=!list.length;
  const sig=JSON.stringify([s.meetingRecordId,list]);
  if(sig!==reviewSignature){
    reviewSignature=sig;
    changes.innerHTML=list.map(({label,values})=>{
      const entries=Object.entries(values).filter(([key])=>key!=='theme');
      const had=entries.map(([key])=>display(s[key])).filter(Boolean).join(' · ')||'—';
      const next=entries.map(([,value])=>display(value)).filter(Boolean).join(' · ')||'—';
      return `<label><input type="checkbox" value="${esc(label)}"><span><strong>${esc(label)}</strong>
        <small>Poster · ${esc(had)}</small><small>Agenda · ${esc(next)}</small></span></label>`;
    }).join('');
    if(!list.length){
      review.hidden=true;
      byId('v725ReviewUpdates').setAttribute('aria-expanded','false');
    }
  }
  const speakers=poster.speakers();
  if(rows.dataset.meeting===s.meetingRecordId&&
     [...rows.querySelectorAll('input')].map(input=>input.value).join('\u0001')===
     speakers.flatMap(row=>speakerKeys.map(key=>row[key])).join('\u0001'))return;
  rows.dataset.meeting=s.meetingRecordId;
  rows.innerHTML=speakers.map((row,index)=>`<div class="v725-speaker-row">
    <label>Speaker name<input value="${esc(row.name)}"></label>
    <label>Speech title<input value="${esc(row.title)}"></label>
    <button type="button" class="btn ghost compact" data-v725-remove-speaker="${index}" aria-label="Remove speaker ${index+1}">Remove</button>
  </div>`).join('');
}

/* ===== function reviewPosterUpdates ===== */
function reviewPosterUpdates(){
  refreshPosterEditor();
  const button=byId('v725ReviewUpdates');
  if(byId('v725PosterNotice').hidden)return;
  review.hidden=false;
  button.setAttribute('aria-expanded','true');
  button.scrollIntoView({block:'nearest'});
  review.querySelector('input')?.focus({preventScroll:true});
}