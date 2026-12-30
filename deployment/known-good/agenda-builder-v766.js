/* Known-good agenda builder (not the WhatsApp parser, which has its own file) code, taken from the v766 leader app (30 Dec 2026), when it worked.
 * Restore from here if a later version breaks it. Pieces are in the order they appear in the app:
 * top-level functions and the app's named <script> blocks.
 * Changed for the public repository: embedded pictures are replaced by REMOVED_IMAGE, saved
 * officer details and emails are removed, and people's names are made up. Put those back from
 * the app when restoring. */

/* ===== function agendaToastmastersLogoUrl ===== */
function agendaToastmastersLogoUrl(){
  // PNG is the primary transparent official globe, including print previews.
  // The original SVG remains available strictly as an image-loading fallback.
  return AGENDA_OFFICIAL_GLOBE_PNG_V373 || AGENDA_OFFICIAL_GLOBE_SVG_V372;
}

/* ===== function standardizeAgendaProjectFields ===== */
function standardizeAgendaProjectFields(projectNum,projectName,time,pathway=''){
  const givenCode=String(projectNum||'').replace(/\s+/g,'').toUpperCase();
  const givenName=String(projectName||'').trim();
  const project=projectCatalogEntry(pathway,projectNum,projectName);
  if(!project)return {projectNum:givenCode,projectName:givenName,time:String(time||'').trim()};
  // Explicit project codes take precedence when an imported title conflicts with the catalog.
  // Otherwise an imported L2P3 could silently become L2P2 based on its prose title.
  if(/^L\d+P\d+[A-Z]?$/i.test(givenCode) && standardProjectKey(project.code)!==standardProjectKey(givenCode)){
    return {projectNum:givenCode,projectName:givenName||project.name,time:String(time||'').trim(),projectNote:'Imported project code/title conflict. Review this project before finalizing.'};
  }
  return {projectNum:project.code,projectName:project.name,time:project.timeVerified===false?String(time||'').trim():project.time,projectType:project.type,projectNote:project.note||'',timerReference:project.timerReference||''};
}

/* ===== function standardizeAgendaSpeakerRecord ===== */
function standardizeAgendaSpeakerRecord(s){
  const source=s||{},pathway=canonicalPathwayName(source.pathway||'');
  const project=standardizeAgendaProjectFields(source.projectNum||'',source.projectName||'',source.time||'',pathway);
  return {...source,pathway,projectNum:project.projectNum,projectName:project.projectName,time:project.time||source.time||'',projectType:project.projectType||source.projectType||'',projectNote:project.projectNote||source.projectNote||'',timerReference:project.timerReference||source.timerReference||''};
}

/* ===== function agendaPathwayChanged ===== */
function agendaPathwayChanged(input){
  if(!input)return;normalizeMemberPathwayInput(input);
  const row=input.closest?.('.agenda-speaker-edit-row'),projectInput=row?.querySelector('.agenda-sp-project-num');
  if(projectInput){refreshStandardProjectDatalist(input.value);if(projectInput.value)agendaStandardProjectChanged(projectInput);}
}

/* ===== function agendaProjectInputFocused ===== */
function agendaProjectInputFocused(input){const row=input?.closest?.('.agenda-speaker-edit-row');refreshStandardProjectDatalist(row?.querySelector('.agenda-sp-pathway')?.value||'');}

/* ===== function agendaStandardProjectChanged ===== */
function agendaStandardProjectChanged(input){
  const row=input?.closest?.('.agenda-speaker-edit-row');if(!row)return;
  const pathway=canonicalPathwayName(row.querySelector('.agenda-sp-pathway')?.value||'');
  const name=row.querySelector('.agenda-sp-project-name'),time=row.querySelector('.agenda-sp-time');
  const project=projectCatalogEntry(pathway,input.value,name?.value||'');
  if(project){
    input.value=project.code;
    if(name){name.value=project.name;name.readOnly=true;name.classList.add('agenda-standard-locked');}
    if(time){
      const lockTime=project.timeVerified!==false&&!!project.time;
      if(lockTime)time.value=project.time;
      time.readOnly=lockTime;time.classList.toggle('agenda-standard-locked',lockTime);
      time.title=project.note||project.timerReference||(lockTime?'':'Timer not verified — enter manually');
      if(!lockTime&&!time.value.trim())time.placeholder='Enter timer manually';
    }
  }else{
    if(name){name.readOnly=false;name.classList.remove('agenda-standard-locked');}
    if(time){time.readOnly=false;time.classList.remove('agenda-standard-locked');time.title='';time.placeholder='e.g. 5 - 7 minutes';}
  }
}

/* ===== function agendaCleanInformalName ===== */
function agendaCleanInformalName(value){
  return agendaBareNameV606(String(value||'').trim())
    .replace(/^\s*(?:DTM|TM)\s+/i,'')
    .replace(/\s*\([^)]{1,20}\)\s*$/,'')
    .replace(/\s+/g,' ')
    .trim();
}

/* ===== function agendaPreferredInformalName ===== */
function agendaPreferredInformalName(raw,hit){
  const clean=agendaCleanInformalName(raw);
  const canonical=String(hit?.canonicalName||'').trim();
  const preferred=String(hit?.displayName||'').trim();
  /* v525: a hand-typed informal name ("Bima", "Pak Joko") is kept, but a full official name, even spelled slightly
     differently from the roster ("I Made Surya Bima Arya Martana"), gives way to the member's tagged nickname. */
  const hasNick=preferred && (!canonical || normalized(preferred)!==normalized(canonical));
  const fullish=w=>{const t=String(w||'').split(/\s+/).filter(Boolean);return t.length>=3||(canonical&&t.length>=2&&t.every(x=>normalized(canonical).includes(normalized(x))));};
  if(clean && canonical && normalized(clean)!==normalized(canonical) && !(hasNick && fullish(clean)))return clean;
  if(hasNick)return preferred;
  return clean||preferred||canonical||String(raw||'').trim();
}

/* ===== function agendaClubShortAlias ===== */
function agendaClubShortAlias(club){
  if(!club)return '';
  const p=publicClubProfile(club||{});
  const preferred=[
    p?.posterCode,
    ...(clubAliases(club)||[]),
    p?.calendarBrand?.shortName,
    p?.calendarShortName
  ].map(v=>String(v||'').trim()).find(Boolean);
  if(preferred)return preferred;
  const words=String(club.name||'').replace(/toastmasters|club/ig,' ').trim().split(/\s+/).filter(Boolean);
  if(words.length>1)return words.map(w=>w[0]).join('').toUpperCase();
  return words[0]||'';
}

/* ===== function agendaClubFromAlias ===== */
function agendaClubFromAlias(value){
  const token=normalized(value||'');if(!token)return null;
  return (db.clubs||[]).find(c=>clubIdentityNames(c).some(name=>normalized(name)===token))||null;
}

/* ===== function agendaRawClubHint ===== */
function agendaRawClubHint(value){
  const m=String(value||'').trim().match(/\(([^()]{2,30})\)\s*$/);
  if(!m)return null;
  return agendaClubFromAlias(m[1]);
}

/* ===== function agendaIdentityMemberships ===== */
function agendaIdentityMemberships(hit,opts={}){
  const exact=opts.memberKey?(db.memberRecords||[]).find(m=>m.key===opts.memberKey):null;
  const member=hit?.member||exact||null;
  const id=normalized(hit?.memberId||member?.memberId||'');
  const canonical=normalized(hit?.canonicalName||member?.name||'');
  const rows=(db.memberRecords||[]).filter(m=>m.active!==false&&(
    (id&&normalized(m.memberId||'')===id)||
    (!id&&canonical&&normalized(m.name||'')===canonical)
  ));
  if(exact&&!rows.some(m=>m.key===exact.key))rows.unshift(exact);
  return rows;
}

/* ===== function agendaExternalClubSuffix ===== */
function agendaExternalClubSuffix(raw,hit,record,opts={}){
  const meetingNo=normalized(record?.clubNumber||'');
  if(!meetingNo)return '';
  const hinted=agendaRawClubHint(raw);
  if(hinted&&normalized(hinted.number)!==meetingNo)return agendaClubShortAlias(hinted);

  const memberships=agendaIdentityMemberships(hit,opts);
  if(memberships.some(m=>normalized(m.clubNumber||'')===meetingNo))return '';

  const preferredRecord=(opts.memberKey&&memberships.find(m=>m.key===opts.memberKey))||hit?.member||memberships[0]||null;
  const externalNo=normalized(preferredRecord?.clubNumber||'');
  if(!externalNo||externalNo===meetingNo)return '';
  const club=(db.clubs||[]).find(c=>normalized(c.number||'')===externalNo)||null;
  return agendaClubShortAlias(club);
}

/* ===== function agendaMeetingPersonName ===== */
function agendaMeetingPersonName(value,record,opts={}){
  const typed=agendaPrintValue(value);if(!typed)return '';
  const typedParts=agendaSplitCredentialV606(typed),raw=agendaBareNameV606(typed); // v606: typed TM / DTM never doubles with the toggle
  const hit=resolveMemberIdentity(raw,record?.clubNumber||'');
  const base=agendaPreferredInformalName(raw,hit);
  const member=((db.memberRecords||[]).find(m=>opts.memberKey&&m.key===opts.memberKey)||null)||hit?.member||null;
  const credential=record?.useTmPrefix?`${(memberIsDTM(member)||typedParts.credential==='DTM')?'DTM':'TM'} `:'';
  const clubSuffix=agendaExternalClubSuffix(raw,hit,record,opts);
  return `${credential}${base}${clubSuffix?` (${clubSuffix})`:''}`.trim();
}

/* ===== function agendaLinkMeetingIdentities ===== */
function agendaLinkMeetingIdentities(record,club){
  if(!record)return record;
  const clubNumber=club?.number||record.clubNumber||'';
  record.identityLinks=record.identityLinks||{roles:{},speakers:[]};
  record.identityLinks.roles=record.identityLinks.roles||{};
  record.roles=record.roles||{};
  Object.keys(record.roles).forEach(role=>{
    const raw=record.roles[role];if(!raw)return;
    const hit=resolveMemberIdentity(raw,clubNumber);if(!hit)return;
    record.identityLinks.roles[role]={memberKey:hit.key,memberId:hit.memberId,canonicalName:hit.canonicalName};
    record.roles[role]=agendaPreferredInformalName(raw,hit);
  });
  record.identityLinks.speakers=[];
  (record.speakers||[]).forEach((s,i)=>{
    const link={};
    const sp=resolveMemberIdentity(s.name,clubNumber);
    if(sp){s.memberKey=sp.key;s.memberId=sp.memberId;s.canonicalName=sp.canonicalName;s.name=agendaPreferredInformalName(s.name,sp);link.speaker={memberKey:sp.key,memberId:sp.memberId,canonicalName:sp.canonicalName};}
    const ev=resolveMemberIdentity(s.evaluator,clubNumber);
    if(ev){s.evaluatorMemberKey=ev.key;s.evaluatorMemberId=ev.memberId;s.evaluatorCanonicalName=ev.canonicalName;s.evaluator=agendaPreferredInformalName(s.evaluator,ev);link.evaluator={memberKey:ev.key,memberId:ev.memberId,canonicalName:ev.canonicalName};}
    record.identityLinks.speakers[i]=link;
  });
  return record;
}

/* ===== function communityAgendaISO ===== */
function communityAgendaISO(year,month,day){
  return `${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
}

/* ===== function communityAgendaDayLabel ===== */
function communityAgendaDayLabel(iso){
  if(!iso)return '';
  const d=new Date(`${iso}T12:00:00`);
  if(isNaN(d))return prettyDate(iso);
  const weekday=d.toLocaleDateString('en-US',{weekday:'long'});
  const date=d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
  return `${weekday} · ${date}`;
}

/* ===== function communityAgendaWeekKey ===== */
function communityAgendaWeekKey(iso){
  const d=new Date(`${iso}T12:00:00`);
  if(isNaN(d))return iso;
  const mondayOffset=(d.getDay()+6)%7;
  d.setDate(d.getDate()-mondayOffset);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

/* ===== function agendaTemplateKey ===== */
function agendaTemplateKey(value){
  const raw=String(value||'regular4');
  const direct=['regular5','regular4','regular3','regular2','regular1','edu3','edu2','installation','marathon'];
  return AGENDA_TEMPLATES[raw]?.alias||(direct.includes(raw)?raw:'regular4');
}

/* ===== function agendaTemplatePrefs ===== */
function agendaTemplatePrefs(){
  if(!db.database)ensureCentralDatabase(db);
  if(!db.database.agendaTemplatePrefs||typeof db.database.agendaTemplatePrefs!=='object')db.database.agendaTemplatePrefs={};
  return db.database.agendaTemplatePrefs;
}

/* ===== function agendaClubTemplate ===== */
function agendaClubTemplate(clubNumber){
  return agendaTemplateKey(agendaTemplatePrefs()[normalized(clubNumber)]||'classic');
}

/* ===== function saveAgendaTemplatePreference ===== */
function saveAgendaTemplatePreference(value){
  const record=communityAgendaCurrentRecord();
  const clubNumber=record?.clubNumber||$('agendaImportClub')?.value||'';
  const key=agendaTemplateKey(value);
  if(clubNumber){
    agendaTemplatePrefs()[normalized(clubNumber)]=key;
    if(record)record.template=key;
    saveData();
    renderCommunityAgendaRecord();
  }
}

/* ===== function setAgendaTemplate ===== */
function setAgendaTemplate(value){
  const key=agendaTemplateKey(value);
  const select=$('agendaEditTemplate');
  const preview=$('agendaPreviewTemplateSelect');
  if(select)select.value=key;
  if(preview)preview.value=key;
  saveAgendaTemplatePreference(key);
}

/* ===== function agendaClubStyleMatchV374 ===== */
function agendaClubStyleMatchV374(record){
  const clubNumber=String(record?.clubNumber||record?.clubId||'').replace(/\D/g,'').padStart(8,'0');
  const clubName=normalized(record?.clubName||'');
  // Identify the individual club.  Never infer from Area/Division or a shared city.
  if(clubNumber==='00692744'||clubName==='surabayatoastmastersclub')return 'stc';
  if(clubNumber==='28680376'||clubName==='balispeakersclub')return 'bsc';
  if(clubNumber==='00763437'||clubName==='balitoastmastersclub')return 'btc';
  if(clubNumber==='06607804'||clubName==='bintuluspeakersclub'||clubName==='bintuluspeakers')return 'bintulu';
  if(clubNumber==='04634530'||clubName==='ubudtoastmastersclub'||clubName==='ubudtoastmasters')return 'stcFlipped';
  if(clubNumber==='01505268'||clubName==='magicalbalitoastmastersclub'||clubName==='magicalbalitoastmasters')return 'mbtc2026';
  if(clubNumber==='28679045'||clubName==='balitrainerscoachestoastmastersclub'||clubName==='balitrainersandcoachestoastmastersclub'||clubName==='balitctoastmastersclub')return 'baliTnc';
  if(clubNumber==='28680580'||clubName==='makassartoastmastersclub')return 'makassarGrid';
  return '';
}

/* ===== function agendaStableRandomStyleV374 ===== */
function agendaStableRandomStyleV374(record){
  // A varied yet deterministic choice per meeting: no flicker on re-render/export.
  // Include meeting identity so separate meetings of the same club may have distinct styles.
  const key=[record?.clubNumber||'',record?.clubName||'',record?.meetingDate||'',record?.id||''].join('|');
  let hash=2166136261;
  for(let i=0;i<key.length;i++)hash=Math.imul(hash^key.charCodeAt(i),16777619)>>>0;
  return AGENDA_AUTO_VARIANTS_V374[hash%AGENDA_AUTO_VARIANTS_V374.length];
}

/* ===== function agendaVisualStyleAuto ===== */
function agendaVisualStyleAuto(record){
  return agendaClubStyleMatchV374(record)||agendaStableRandomStyleV374(record);
}

/* ===== function agendaStyleDescriptionV374 ===== */
function agendaStyleDescriptionV374(record){
  const selected=agendaVisualStyle(record);
  const descriptions={
    stc:'Maroon Masthead · Blue Programme',
    stcFlipped:'Deep Blue Masthead · Maroon Programme',
    bsc:'Peach Editorial · Meeting Timeline',
    btc:'Blue Structured · Session Table',
    baliTnc:'Navy & Gold · Workshop Sheet',
    bintulu:'Maroon Minimal · Officer Column',
    btcClassic:'Monochrome Classic · Time Grid',
    ubudClassic:'Teal Heritage · Classic Timetable',
    mbtc2026:'Charcoal & Teal · Word Sidebar',
    mbtc2025:'Burgundy Anniversary · Navy Programme',
    makassarGrid:'Pale Blue · Detailed Programme Grid',
  };
  const label=descriptions[selected]||'Agenda design';
  if(agendaVisualStyleChoice!=='auto')return `Manual choice · ${label}`;
  if(agendaClubStyleMatchV374(record))return `Matched to club · ${label}`;
  return `Varied design for this meeting · ${label}`;
}

/* ===== function agendaVisualStyle ===== */
function agendaVisualStyle(record){
  if(agendaVisualStyleChoice==='ubudClassic')agendaVisualStyleChoice='stcFlipped';
  return agendaVisualStyleChoice==='auto'?agendaVisualStyleAuto(record):agendaVisualStyleChoice;
}

/* ===== function setAgendaVisualStyle ===== */
function setAgendaVisualStyle(value){
  if(value==='ubudClassic')value='stcFlipped';
  agendaVisualStyleChoice=['auto','bsc','btc','stc','stcFlipped','bintulu','btcClassic','ubudClassic','mbtc2026','mbtc2025','baliTnc','makassarGrid'].includes(value)?value:'auto';
  const select=$('agendaVisualStyle');if(select)select.value=agendaVisualStyleChoice;
  const record=communityAgendaCurrentRecord();
  const note=$('agendaVisualStyleNote');
  if(note&&record){
    const style=agendaVisualStyle(record);
    note.textContent=agendaStyleDescriptionV374(record);
  }
  if(record&&generatedMeetingsV725.has(record.id)){const view=$('agendaGeneratedView');if(view)view.innerHTML=agendaA4HTML(record);}
  if(typeof window.refreshAgendaTemplateLibraryV371==='function')window.refreshAgendaTemplateLibraryV371();
}

/* ===== function agendaCurrentOfficers ===== */
function agendaCurrentOfficers(clubNumber){
  const rows=(db.officerRecords||[]).filter(o=>
    normalized(o.clubNumber)===normalized(clubNumber) &&
    (typeof officerIsPast!=='function'||!officerIsPast(o))
  );
  const role=(name)=>{
    const raw=rows.find(o=>normalized(o.role)===normalized(name))?.name||'';
    const hit=resolveMemberIdentity(raw,clubNumber);
    return hit?.canonicalName||raw;
  };
  return {
    president:role('Club President'),
    vpEducation:role('Club VP Education'),
    vpMembership:role('Club VP Membership'),
    saa:role('Club Sergeant at Arms'),
    secretary:role('Club Secretary'),
    vpPr:role('Club VP PR'),
    treasurer:role('Club Treasurer')
  };
}

/* ===== function agendaNextMeetingDateForClub ===== */
function agendaNextMeetingDateForClub(club,fromISO=''){
  if(!club)return '';
  const p=publicClubProfile(club);
  const schedule=p.meetingSchedule||'';
  if(!schedule)return '';
  const zone=clubTimezoneInfo(club,p).alias;
  const today=fromISO||communityDisplayNow(zone).iso;
  const base=new Date(`${today}T12:00:00`);
  if(isNaN(base))return '';
  for(let add=0;add<8;add++){
    const cursor=new Date(base.getFullYear(),base.getMonth()+add,1);
    const y=cursor.getFullYear(),m=cursor.getMonth();
    const days=recurringMeetingDays(schedule,y,m);
    for(const day of days){
      const iso=`${y}-${String(m+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
      if(iso>=today)return iso;
    }
  }
  return '';
}

/* ===== function agendaNextMeetingAfter ===== */
function agendaNextMeetingAfter(club,dateISO){
  if(!club||!dateISO)return '';
  const d=new Date(`${dateISO}T12:00:00`);
  if(isNaN(d))return '';
  d.setDate(d.getDate()+1);
  const start=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  return agendaNextMeetingDateForClub(club,start);
}

/* ===== function agendaClubDefaults ===== */
function agendaClubDefaults(club,dateISO=''){
  if(!club)return {};
  const p=publicClubProfile(club);
  const exco=agendaCurrentOfficers(club.number);
  const meetingDate=dateISO||agendaNextMeetingDateForClub(club);
  return {
    clubNumber:club.number,
    clubName:club.name,
    area:club.area,
    meetingDate,
    nextMeetingDate:agendaNextMeetingAfter(club,meetingDate),
    startTime:meetingTimeLabel(p.meetingSchedule||'')||'7:00 PM',
    timezone:clubTimezoneInfo(club,p).alias,
    venue:p.publicLocation||p.locationTitle||[club.city,club.island].filter(Boolean).join(' · '),
    template:agendaClubTemplate(club.number),
    exco,
    roles:{
      saa:exco.saa||'',
      president:exco.president||'',
      tom:'',
      ttm:'',
      ge:'',
      grammarian:'',
      ahCounter:'',
      timer:'',
      ballotCounter:'',
      tableTopicsEvaluator:'',
      registration:'',
      documentation:'',
      guestGreeter:''
    }
  };
}

/* ===== function agendaRefreshMemberDatalist ===== */
function agendaRefreshMemberDatalist(clubNumber){
  const list=$('agendaMemberNames');if(!list)return;
  const active=(db.memberRecords||[]).filter(m=>m.active!==false&&m.name);
  const seen=new Set(),options=[];
  const sorted=active.slice().sort((a,b)=>{
    const aOwn=normalized(a.clubNumber)===normalized(clubNumber)?0:1;
    const bOwn=normalized(b.clubNumber)===normalized(clubNumber)?0:1;
    return aOwn-bOwn||String(a.name).localeCompare(String(b.name));
  });
  sorted.forEach(m=>{
    const labelBase=`${m.clubName||m.area||'Division G'}${m.memberId?` · #${m.memberId}`:''}`;
    const values=[m.name,memberChineseName(m),...memberNicknames(m)].filter(Boolean);
    values.forEach(value=>{
      const key=normalized(value);if(!key||seen.has(key))return;seen.add(key);
      const isCanonical=normalized(value)===normalized(m.name),isChinese=normalized(value)===normalized(memberChineseName(m));
      const link=isCanonical?(memberPrimaryNickname(m)?` · known as ${memberPrimaryNickname(m)}`:''):(isChinese?` · 中文名 · ${m.name}`:` · ${m.name}`);
      options.push(`<option value="${esc(value)}" label="${esc(labelBase+link)}"></option>`);
    });
  });
  list.innerHTML=options.join('');
}

/* ===== function agendaRecordsForClub ===== */
function agendaRecordsForClub(clubNumber){
  const key=normalized(clubNumber||'');
  return agendaStore().filter(r=>normalized(r.clubNumber)===key);
}

/* ===== function agendaPreferredRecordForClub ===== */
function agendaPreferredRecordForClub(clubNumber){
  const rows=agendaRecordsForClub(clubNumber);
  if(!rows.length)return null;
  const club=(db.clubs||[]).find(c=>normalized(c.number)===normalized(clubNumber));
  const today=club?communityDisplayNow(clubTimezoneInfo(club,publicClubProfile(club)).alias).iso:new Date().toISOString().slice(0,10);
  const upcoming=rows.filter(r=>r.meetingDate&&r.meetingDate>=today).sort((a,b)=>String(a.meetingDate).localeCompare(String(b.meetingDate)));
  if(upcoming.length)return upcoming[0];
  return rows.slice().sort((a,b)=>String(b.meetingDate||'').localeCompare(String(a.meetingDate||'')))[0]||null;
}

/* ===== function agendaDefaultAttendance ===== */
function agendaDefaultAttendance(record,club){
  if(!club)return '';
  const series=window.meetingSeriesOfClubV500?.(club).find(item=>item.key===record.meetingSeriesV500);
  const profile=publicClubProfile(club);
  const mode=series?.mode||clubRecurringSeries(club).find(item=>item.primary)?.meetingMode||
    profile.meetingMode||club.mode||'In-person';
  return {'ONLINE':'Online','HYBRID':'Hybrid','IN PERSON':'In-person'}[calendarModeShort(mode)]||'';
}

/* ===== function agendaRefreshRecordClubData ===== */
function agendaRefreshRecordClubData(record,club){
  if(!record||!club)return record;
  const defaults=agendaClubDefaults(club,record.meetingDate);
  record.clubNumber=club.number;
  record.clubName=club.name;
  record.mode=record.attendanceOverride||agendaDefaultAttendance(record,club);
  record.area=club.area;
  // Exco is club master data, not meeting-specific data. Always refresh it from the Officer/Exco directory.
  record.exco={...(defaults.exco||{})};
  record.roles=record.roles||{};
  // Preserve imported/edited meeting roles such as Acting President; only fill genuinely blank roles.
  if(agendaIsPlaceholder(record.roles.president))record.roles.president=defaults.roles?.president||'';
  if(agendaIsPlaceholder(record.roles.saa))record.roles.saa=defaults.roles?.saa||'';
  record.timezone=record.timezone||defaults.timezone;
  record.startTime=record.startTime||defaults.startTime;
  const formerVenueDefault=[club.city,club.island].filter(Boolean).join(' · ');
  if(!record.venue||record.venue===formerVenueDefault)record.venue=defaults.venue;
  record.nextMeetingDate=record.nextMeetingDate||defaults.nextMeetingDate;
  record.template=record.template||defaults.template;
  if(record.useTmPrefix===undefined)record.useTmPrefix=!!club?.agendaUseTmPrefix;
  agendaLinkMeetingIdentities(record,club);
  return record;
}

/* ===== function agendaCreateDraftForClub ===== */
function agendaCreateDraftForClub(club){
  if(!club)return null;
  const defaults=agendaClubDefaults(club);
  const record={
    id:`agenda-${normalized(club.number)}-${defaults.meetingDate||Date.now()}`,
    ...defaults,
    theme:'',
    wordOfDay:{word:'',pronunciation:'',definition:''},
    speakers:[],
    education:null,
    source:{type:'club-defaults',importedAt:new Date().toISOString()}
  };
  record.warnings=agendaValidateMeeting(record);
  const store=agendaStore();
  const idx=store.findIndex(r=>normalized(r.clubNumber)===normalized(record.clubNumber)&&r.meetingDate===record.meetingDate);
  if(idx>=0){
    const existing=store[idx];
    agendaRefreshRecordClubData(existing,club);
    existing.warnings=agendaValidateMeeting(existing);
    return existing;
  }
  store.push(record);
  return record;
}

/* ===== function agendaClubChanged ===== */
function agendaClubChanged(){
  meetingClubFilterTouchedV725 = true;
  renderCommunityAgendaPrototype(true);
}

/* ===== function createAgendaMeetingFromClub ===== */
function createAgendaMeetingFromClub(){
  if(window.hdgV725?.confirmTimer(createAgendaMeetingFromClub))return;
  const club=(db.clubs||[]).find(c=>normalized(c.number)===normalized($('agendaImportClub')?.value));
  if(!club)return;
  const record=agendaCreateDraftForClub(club);
  agendaRefreshRecordClubData(record,club);
  record.warnings=agendaValidateMeeting(record);
  saveData();
  renderCommunityAgendaPrototype();
  selectCommunityAgendaMeeting(record.id);
  const disclosure=$('agendaRecordEditorDisclosure');if(disclosure)disclosure.open=true;
}

/* ===== function agendaEnrichWithClubDefaults ===== */
function agendaEnrichWithClubDefaults(record,club){
  const defaults=agendaClubDefaults(club,record.meetingDate);
  record.clubNumber=club.number;
  record.clubName=club.name;
  record.area=club.area;
  record.startTime=record.startTime||defaults.startTime;
  record.timezone=record.timezone||defaults.timezone;
  record.venue=record.venue||defaults.venue;
  record.nextMeetingDate=record.nextMeetingDate||defaults.nextMeetingDate;
  record.template=record.template||defaults.template;
  if(record.useTmPrefix===undefined)record.useTmPrefix=!!club?.agendaUseTmPrefix;
  record.exco={...(defaults.exco||{})};
  record.roles={...defaults.roles,...(record.roles||{})};
  if(agendaIsPlaceholder(record.roles.president))record.roles.president=defaults.roles.president;
  if(agendaIsPlaceholder(record.roles.saa))record.roles.saa=defaults.roles.saa;
  return record;
}

/* ===== function agendaSpeakerEditorHTML ===== */
function agendaSpeakerEditorHTML(record){
  const speakers=(record?.speakers||[]);
  if(!speakers.length)return '<div class="agenda-empty-state">No prepared speakers yet. Use “+ Speaker” to add one.</div>';
  return speakers.map((s,i)=>{
    const hit=resolveMemberIdentity(s.name,record?.clubNumber||'');
    const savedPathway=hit?.member?memberPathway(hit.member):'';
    const pathway=canonicalPathwayName(s.pathway||savedPathway||'');
    const project=standardizeAgendaProjectFields(s.projectNum||'',s.projectName||'',s.time||'',pathway);
    const projectEntry=projectCatalogEntry(pathway,project.projectNum,project.projectName);
    const isStandardProject=!!projectEntry;
    const lockStandardTime=!!(projectEntry&&projectEntry.timeVerified!==false&&projectEntry.time);
    const profileNote=hit?`✓ ${hit.canonicalName||s.name}${savedPathway?` · ${pathwayDisplayName(savedPathway)}`:''}`:'Not linked';
    return `<div class="agenda-speaker-edit-row" data-speaker-index="${i}" data-member-key="${esc(hit?.key||s.memberKey||'')}">
      <div class="agenda-speaker-index">${i+1}</div>
      <div class="field"><label>Speaker</label><input class="agenda-sp-name" list="agendaMemberNames" value="${esc(s.name||'')}" onchange="agendaSpeakerMemberChanged(this)"></div>
      <div class="field"><label>Speech title</label><input class="agenda-sp-title" value="${esc(s.title||'')}"></div>
      <div class="field"><label>Evaluator</label><input class="agenda-sp-evaluator" list="agendaMemberNames" value="${esc(s.evaluator||'')}"></div>
      <button class="btn ghost agenda-speaker-remove" type="button" onclick="removeAgendaSpeakerRow(${i})">×</button>
      <div class="agenda-speaker-details">
        <div class="field"><label>Pathway</label><div class="agenda-sp-pathway-wrap">${pathwayBadgeHTML(pathway)}<input class="agenda-sp-pathway" list="agendaPathwayNames" value="${esc(pathway)}" onchange="agendaPathwayChanged(this);refreshPathwayInputBadge(this)"></div><div class="small pathway-category-note">${esc(pathwayCategoryLabel(pathway))}</div></div>
        <div class="field"><label>Level / project</label><input class="agenda-sp-project-num" list="agendaProjectCodes" value="${esc(project.projectNum)}" onfocus="agendaProjectInputFocused(this)" onchange="agendaStandardProjectChanged(this)"></div>
        <div class="field"><label>Project name</label><input class="agenda-sp-project-name${isStandardProject?' agenda-standard-locked':''}" value="${esc(project.projectName)}" ${isStandardProject?'readonly':''}></div>
        <div class="field"><label>Timer reference</label><input class="agenda-sp-time${lockStandardTime?' agenda-standard-locked':''}" value="${esc(project.time||s.time||'')}" ${lockStandardTime?'readonly':''} placeholder="${lockStandardTime?'':'Enter timer manually'}"></div>
      </div>
      <div class="agenda-speaker-profile-note ${hit?'is-linked':'is-unlinked'}">${esc(profileNote)}</div>
    </div>`;
  }).join('');
}

/* ===== function renderAgendaRecordEditor ===== */
function renderAgendaRecordEditor(record){
  const editor=$('agendaRecordEditorDisclosure');
  const host=$('agendaSpeakerEditor');
  if(!editor||!host)return;
  if(!record){editor.hidden=true;return;}
  editor.hidden=false;
  agendaRefreshMemberDatalist(record.clubNumber);
  refreshMemberPathwayDatalist();
  const set=(id,value)=>{const el=$(id);if(el)el.value=value||''};
  set('agendaEditDate',record.meetingDate);
  set('agendaEditTemplate',agendaTemplateKey(record.template||agendaClubTemplate(record.clubNumber)));
  set('agendaEditFlow',agendaMeetingFlow(record));
  if(typeof agendaRefreshMeetingFlowCardsV448==='function')agendaRefreshMeetingFlowCardsV448();
  set('agendaEditTopicsCount',String(agendaPlannedTopicsCount(record)));
  set('agendaEditBreakMinutes',String(agendaBreakMinutes(record)));
  agendaMeetingFlowEditorSummary();
  set('agendaEditTheme',record.theme);
  agendaUpdateThemeReadPillV424();
  set('agendaEditWord',record.wordOfDay?.word);
  set('agendaEditWordPron',record.wordOfDay?.pronunciation);
  set('agendaEditWordDef',record.wordOfDay?.definition);
  set('agendaEditVenue',record.venue);
  set('agendaEditMeetingMode',record.attendanceOverride||'');
  const attendanceDefault=$('agendaEditMeetingMode')?.options[0];
  if(attendanceDefault){const effective=agendaDefaultAttendance(record,(db.clubs||[]).find(c=>c.number===record.clubNumber));attendanceDefault.textContent=effective?'Club default · '+effective:'Use club default';}
  if($('agendaUseTmPrefix'))$('agendaUseTmPrefix').checked=!!record.useTmPrefix;
  set('agendaEditPresident',record.roles?.president);
  set('agendaEditActingPresident',record.roles?.actingPresident);
  if($('agendaActingPresidentEnabled'))$('agendaActingPresidentEnabled').checked=!!String(record.roles?.actingPresident||'').trim();
  set('agendaEditSaa',record.roles?.saa);
  set('agendaEditActingSaa',record.roles?.actingSaa);
  if($('agendaActingSaaEnabled'))$('agendaActingSaaEnabled').checked=!!String(record.roles?.actingSaa||'').trim();
  if(typeof agendaSyncActingRolesV406==='function')agendaSyncActingRolesV406();
  set('agendaEditTom',record.roles?.tom);
  set('agendaEditTtm',record.roles?.ttm);
  set('agendaEditGe',record.roles?.ge);
  set('agendaEditGrammarian',record.roles?.grammarian);
  set('agendaEditAhCounter',record.roles?.ahCounter);
  set('agendaEditTimer',record.roles?.timer);
  set('agendaEditBallotCounter',record.roles?.ballotCounter);
  set('agendaEditTte',record.roles?.tableTopicsEvaluator);
  set('agendaEditRegistration',record.roles?.registration);
  set('agendaEditDocumentation',record.roles?.documentation);
  set('agendaEditGuestGreeter',record.roles?.guestGreeter);
  agendaMeetingFlowEditorSummary();
  host.innerHTML=agendaSpeakerEditorHTML(record);
  if(typeof agendaAutoLookupWordOfDayForRecord==='function') agendaAutoLookupWordOfDayForRecord(record);
}

/* ===== function agendaSpeakerMemberChanged ===== */
function agendaSpeakerMemberChanged(input){
  const row=input?.closest?.('.agenda-speaker-edit-row');if(!row)return;
  const record=communityAgendaCurrentRecord();
  const hit=resolveMemberIdentity(input.value,record?.clubNumber||'');
  const note=row.querySelector('.agenda-speaker-profile-note');
  if(!hit){
    row.dataset.memberKey='';
    if(note){note.className='agenda-speaker-profile-note is-unlinked';note.textContent='Not linked';}
    return;
  }
  row.dataset.memberKey=hit.key||'';
  const informal=agendaPreferredInformalName(input.value,hit);
  if(informal)input.value=informal;
  const pathway=row.querySelector('.agenda-sp-pathway');
  const saved=hit.member?memberPathway(hit.member):'';
  if(pathway&&!pathway.value.trim()&&saved)pathway.value=canonicalPathwayName(saved);
  if(note){note.className='agenda-speaker-profile-note is-linked';note.textContent=`✓ ${hit.canonicalName||input.value}${saved?` · ${pathwayDisplayName(saved)}`:''}`;}
}

/* ===== function agendaPersistSpeakerMemberProfiles ===== */
function agendaPersistSpeakerMemberProfiles(record,club){
  if(!$('agendaSyncMemberProfiles')?.checked)return 0;
  let updated=0;
  (record?.speakers||[]).forEach(s=>{
    const pathway=canonicalPathwayName(s.pathway||'');if(!pathway)return;
    const hit=resolveMemberIdentity(s.name,club?.number||record.clubNumber||'');
    if(!hit?.member)return;
    const before=memberPathway(hit.member);
    if(normalized(before)!==normalized(pathway)){setMemberPathway(hit.member,pathway);updated++;}
  });
  refreshMemberPathwayDatalist();
  return updated;
}

/* ===== function agendaReadSpeakerEditor ===== */
function agendaReadSpeakerEditor(rows=document.querySelectorAll('#agendaSpeakerEditor .agenda-speaker-edit-row')){
  return [...rows].map(row=>{
    const pathway=canonicalPathwayName(row.querySelector('.agenda-sp-pathway')?.value.trim()||'');
    const project=standardizeAgendaProjectFields(
      row.querySelector('.agenda-sp-project-num')?.value.trim()||'',
      row.querySelector('.agenda-sp-project-name')?.value.trim()||'',
      row.querySelector('.agenda-sp-time')?.value.trim()||'5 - 7 minutes',
      pathway
    );
    return {
      name:row.querySelector('.agenda-sp-name')?.value.trim()||'',
      title:row.querySelector('.agenda-sp-title')?.value.trim()||'',
      pathway,
      projectNum:project.projectNum,
      projectName:project.projectName,
      time:project.time||'5 - 7 minutes',
      projectType:project.projectType||'',
      projectNote:project.projectNote||'',
      timerReference:project.timerReference||'',
      evaluator:row.querySelector('.agenda-sp-evaluator')?.value.trim()||''
    };
  }).filter(s=>s.name||s.title||s.evaluator||s.pathway||s.projectNum||s.projectName);
}

/* ===== function addAgendaSpeakerRow ===== */
function addAgendaSpeakerRow(){
  const record=communityAgendaCurrentRecord();if(!record)return;
  generatedMeetingsV725.delete(record.id);
  record.speakers=agendaReadSpeakerEditor();
  record.speakers.push({name:'',title:'',pathway:'',projectNum:'',projectName:'',time:'5 - 7 minutes',evaluator:''});
  const host=$('agendaSpeakerEditor');if(host)host.innerHTML=agendaSpeakerEditorHTML(record);
}

/* ===== function removeAgendaSpeakerRow ===== */
function removeAgendaSpeakerRow(index){
  const record=communityAgendaCurrentRecord();if(!record)return;
  generatedMeetingsV725.delete(record.id);
  record.speakers=agendaReadSpeakerEditor();
  record.speakers.splice(index,1);
  const host=$('agendaSpeakerEditor');if(host)host.innerHTML=agendaSpeakerEditorHTML(record);
}

/* ===== function saveAgendaRecordEditor ===== */
function saveAgendaRecordEditor(){
  const record=communityAgendaCurrentRecord();if(!record)return;
  generatedMeetingsV725.delete(record.id);
  const club=(db.clubs||[]).find(c=>normalized(c.number)===normalized(record.clubNumber));
  const get=(id)=>$(id)?.value.trim()||'';
  const oldDate=record.meetingDate;
  record.meetingDate=get('agendaEditDate')||record.meetingDate;
  record.template=agendaTemplateKey(get('agendaEditTemplate')||'regular4');
  record.agendaFlow=[AGENDA_FLOW_A,AGENDA_FLOW_B,AGENDA_FLOW_C].includes(get('agendaEditFlow'))?get('agendaEditFlow'):AGENDA_FLOW_A;
  record.tableTopicsPlannedSpeakers=Math.max(1,Math.min(30,parseInt(get('agendaEditTopicsCount'),10)||6));
  record.breakDurationMinutes=agendaBreakMinutes({breakDurationMinutes:get('agendaEditBreakMinutes')});
  record.theme=get('agendaEditTheme');
  record.wordOfDay=record.wordOfDay||{};
  record.wordOfDay.word=get('agendaEditWord');
  record.wordOfDay.pronunciation=get('agendaEditWordPron');
  record.wordOfDay.definition=get('agendaEditWordDef');
  record.venue=get('agendaEditVenue');
  if($('agendaEditMeetingMode'))record.attendanceOverride=get('agendaEditMeetingMode');
  record.mode=record.attendanceOverride||agendaDefaultAttendance(record,club);
  record.useTmPrefix=!!$('agendaUseTmPrefix')?.checked;
  if(club)club.agendaUseTmPrefix=record.useTmPrefix;
  record.roles=record.roles||{};
  record.roles.president=get('agendaEditPresident');
  record.roles.actingPresident=$('agendaActingPresidentEnabled')?.checked?get('agendaEditActingPresident'):'';
  record.roles.saa=get('agendaEditSaa');
  record.roles.actingSaa=$('agendaActingSaaEnabled')?.checked?get('agendaEditActingSaa'):'';
  record.roles.tom=get('agendaEditTom');
  record.roles.ttm=get('agendaEditTtm');
  record.roles.ge=get('agendaEditGe');
  record.roles.grammarian=get('agendaEditGrammarian');
  record.roles.ahCounter=get('agendaEditAhCounter');
  record.roles.timer=get('agendaEditTimer');
  record.roles.ballotCounter=get('agendaEditBallotCounter');
  record.roles.tableTopicsEvaluator=get('agendaEditTte');
  record.roles.registration=get('agendaEditRegistration');
  record.roles.documentation=get('agendaEditDocumentation');
  record.roles.guestGreeter=get('agendaEditGuestGreeter');
  record.speakers=agendaReadSpeakerEditor();
  if(club&&record.meetingDate!==oldDate)record.nextMeetingDate=agendaNextMeetingAfter(club,record.meetingDate);
  agendaLinkMeetingIdentities(record,club);
  const profileUpdates=agendaPersistSpeakerMemberProfiles(record,club);
  const profileStatus=$('agendaMemberProfileSaveStatus');
  if(profileStatus)profileStatus.textContent=profileUpdates?`${profileUpdates} member profile${profileUpdates===1?'':'s'} updated`:'Member profiles checked';
  agendaTemplatePrefs()[normalized(record.clubNumber)]=record.template;
  record.warnings=agendaValidateMeeting(record);
  saveData();
  renderCommunityAgendaPrototype();
  selectCommunityAgendaMeeting(record.id);
}

/* ===== function agendaClubOptions ===== */
function agendaClubOptions(){
  const select=$('agendaImportClub');if(!select)return;
  const old=select.value;
  const clubs=communityScopedClubsForRole().slice().sort((a,b)=>String(a.area).localeCompare(String(b.area))||a.name.localeCompare(b.name));
  select.innerHTML=`<option value="">Choose a club</option>`+clubs.map(c=>`<option value="${esc(c.number)}">${esc(c.area)} · ${esc(c.name)}</option>`).join('');
  select.value=clubs.some(c=>String(c.number)===old)?old:'';
  agendaRefreshMemberDatalist(select.value);
}

/* ===== function agendaValidateMeeting ===== */
function agendaValidateMeeting(record){
  const warnings=[];
  if(record?.source?.type==='whatsapp-paste' && !record?.clubNumber)warnings.push('Club not identified — choose the correct club before saving.');
  const criticalRoleMap=[
    ['tom','TOM'],
    ['ge','GE'],
    ['ttm','TTM'],
    ['timer','Timer'],
    ['saa','SAA']
  ];
  criticalRoleMap.forEach(([key,label])=>{
    if(agendaIsPlaceholder(record.roles?.[key]))warnings.push(`${label} not assigned`);
  });
  if(!record.speakers?.length){
    warnings.push('No confirmed prepared speaker');
  }else{
    record.speakers.forEach((s,i)=>{
      if(!agendaPrintValue(s.name))warnings.push(`Speaker ${i+1} name missing`);
      if(!agendaPrintValue(s.title))warnings.push(`Speaker ${i+1} title missing`);
      if(agendaIsPlaceholder(s.evaluator))warnings.push(`Speaker ${i+1} evaluator missing`);
    });
  }
  return warnings;
}

/* ===== function agendaSaveParsedRecords ===== */
function agendaSaveParsedRecords(parsed,label='meeting'){
  if(window.hdgV725?.confirmTimer(()=>agendaSaveParsedRecords(parsed,label)))return;
  if(parsed.some(record=>!meetingClubAllowedV725(record.clubNumber)))return;
  const store=agendaStore();
  parsed.forEach(record=>{
    generatedMeetingsV725.delete(record.id);
    const idx=store.findIndex(r=>normalized(r.clubNumber)===normalized(record.clubNumber)&&r.meetingDate===record.meetingDate&&record.meetingDate);
    if(idx>=0){
      const previous=store[idx];
      generatedMeetingsV725.delete(previous.id);
      record.id=previous.id;
      if(!record.agendaFlow&&previous.agendaFlow)record.agendaFlow=previous.agendaFlow;
      if(!record.tableTopicsPlannedSpeakers&&previous.tableTopicsPlannedSpeakers)record.tableTopicsPlannedSpeakers=previous.tableTopicsPlannedSpeakers;
      if(record.breakDurationMinutes==null&&previous.breakDurationMinutes!=null)record.breakDurationMinutes=previous.breakDurationMinutes;
      store[idx]=record;
    }else store.push(record);
  });
  saveData();
  renderCommunityAgendaPrototype();
  if(parsed.length){
    selectCommunityAgendaMeeting(parsed[parsed.length-1].id);
    // v408: imported meeting roles should be immediately visible for review.
    // Do not force them open during ordinary rerenders: users can still collapse manually.
    const editor=$('agendaRecordEditorDisclosure');
    const rolesDisclosure=$('agendaRolesDisclosure');
    if(editor)editor.open=true;
    if(rolesDisclosure)rolesDisclosure.open=true;
  }
  const warningCount=parsed.reduce((n,r)=>n+(r.warnings?.length||0),0);
  const status=$('agendaImportStatus');
  if(status){
    status.className=`agenda-import-status ${warningCount?'warning':'success'}`;
    status.textContent=`${parsed.length} ${label}${parsed.length===1?'':'s'} detected and saved.${warningCount?` ${warningCount} critical item${warningCount===1?'':'s'} still need attention.`:' Record is ready for agenda generation.'}`;
  }
  return parsed;
}

/* ===== function parseAndSaveAgendaRoster ===== */
function parseAndSaveAgendaRoster(){
  const raw=$('agendaRosterPaste')?.value||'';
  const status=$('agendaImportStatus');
  if(!raw.trim()){
    if(status){status.className='agenda-import-status warning';status.textContent='Paste a WhatsApp roster first.';}
    return;
  }
  if(agendaLooksLikeWhatsApp(raw)){
    const record=agendaMeetingFromWhatsApp(raw);
    if(!record.meetingDate&&!record.theme&&!record.speakers.length){
      if(status){status.className='agenda-import-status warning';status.textContent='This looks like WhatsApp text, but no meeting details could be extracted.';}
      return;
    }
    if(window.hdgV725?.confirmTimer(parseAndSaveAgendaRoster))return;
    if(!agendaSaveParsedRecords([record],'WhatsApp meeting'))return;
    if(status){
      const missing=record.warnings?.length||0;
      status.className='agenda-import-status v724-result';
      const parsedRoles=[record.roles?.tom&&`TOM ${record.roles.tom}`,record.roles?.ge&&`GE ${record.roles.ge}`,record.roles?.ttm&&`TTM ${record.roles.ttm}`].filter(Boolean).join(' · ');
      const found=[record.clubName||'Club',`${record.speakers.length} speaker${record.speakers.length===1?'':'s'}`,parsedRoles].filter(Boolean).join(' · ');
      status.innerHTML=`<span class="v724-ok">✓ ${esc(found)}</span>${missing?`<ul class="v724-warn">${record.warnings.map(w=>`<li>${esc(w)}</li>`).join('')}</ul>`:''}`;
    }
    return;
  }
  if(status){status.className='agenda-import-status warning';status.textContent="This doesn't look like a meeting roster. Paste the whole WhatsApp message, with its roles and speakers.";}
}

/* ===== function loadAgendaWhatsAppExample ===== */
function loadAgendaWhatsAppExample(){
  const example=`Bali Speaker Club Meeting Roster
*Tuesday, 27 OCTOBER 2026*
*THEME : Small Steps Forward*
WOD : Sacrifice

ROLES :
Sergeant of Arms: *Sari*
Acting President: *Lina*
Toastmaster (TOM): *TONO*
General Evaluator : *DINA*
Topicsmaster : *LINA*
Timer : *ALEX*
Ballot + Operator : *ALEX*

Prepared Speakers
Speaker #1 : *MAYA*
Title : A Lesson I Learned Late
Project : L1P1 Ice Breaker
Time: 4-6'
Evaluator : Dina`;
  if($('agendaRosterPaste'))$('agendaRosterPaste').value=example;
  if($('agendaImportStatus')){
    $('agendaImportStatus').className='agenda-import-status';
    $('agendaImportStatus').textContent='WhatsApp example loaded · importing…';
  }
}

/* ===== function clearAgendaPaste ===== */
function clearAgendaPaste(){
  if($('agendaRosterPaste'))$('agendaRosterPaste').value='';
  if($('agendaImportStatus')){
    $('agendaImportStatus').className='agenda-import-status';
    $('agendaImportStatus').textContent='Paste a WhatsApp roster, choose a club, or start a meeting manually.';
  }
}

/* ===== function agendaDurationMinutes ===== */
function agendaDurationMinutes(value,fallback=0){
  const nums=(String(value||'').match(/\d+/g)||[]).map(Number);
  if(!nums.length)return fallback;
  return nums.length>1?nums[0]:nums[0];
}

/* ===== function agendaStartMinutes ===== */
function agendaStartMinutes(record){
  const n=parseClockMinutes(record.startTime);
  return n===null?19*60:n;
}

/* ===== function agendaTimeLabel ===== */
function agendaTimeLabel(minutes){
  return formatClock12(((Math.ceil(minutes)%1440)+1440)%1440).replace(/\s*PM\b/i,'');
}

/* ===== function agendaMeetingFlow ===== */
function agendaMeetingFlow(record){
  const flow=record?.agendaFlow;
  return [AGENDA_FLOW_A,AGENDA_FLOW_B,AGENDA_FLOW_C].includes(flow)?flow:AGENDA_FLOW_A;
}

/* ===== function agendaMeetingFlowStages ===== */
function agendaMeetingFlowStages(record){
  const flow=agendaMeetingFlow(record);
  if(flow===AGENDA_FLOW_B)return ['prepared','topics','break','speechEval','ge'];
  if(flow===AGENDA_FLOW_C)return ['prepared','break','topics','speechEval','ge'];
  return ['prepared','speechEval','break','topics','ge'];
}

/* ===== function agendaMeetingFlowLabelV448 ===== */
function agendaMeetingFlowLabelV448(value){
  if(value===AGENDA_FLOW_B)return 'Speeches → Table Topics → Break → Speech Evaluations → GE Session';
  if(value===AGENDA_FLOW_C)return 'Speeches → Break → Table Topics → Speech Evaluations → GE Session';
  return 'Speeches → Speech Evaluations → Break → Table Topics → GE Session';
}

/* ===== function agendaChooseMeetingFlowV448 ===== */
function agendaChooseMeetingFlowV448(value){
  const el=document.getElementById('agendaEditFlow');
  if(!el)return;
  el.value=[AGENDA_FLOW_A,AGENDA_FLOW_B,AGENDA_FLOW_C].includes(value)?value:AGENDA_FLOW_A;
  agendaMeetingFlowEditorSummary();
  const record=communityAgendaCurrentRecord();
  if(record){
    record.agendaFlow=el.value;
    saveData();
    if(typeof clubPresentationState!=='undefined')clubPresentationState.index=0;
    renderAgendaPresentationPrototype(record,true);
  }
}

/* ===== function agendaRefreshMeetingFlowCardsV448 ===== */
function agendaRefreshMeetingFlowCardsV448(){
  const current=document.getElementById('agendaEditFlow')?.value||AGENDA_FLOW_A;
  document.querySelectorAll('.agenda-flow-choice-v448').forEach(btn=>{
    const active=btn.dataset.flow===current;
    btn.classList.toggle('is-active',active);
    btn.setAttribute('aria-pressed',active?'true':'false');
  });
}

/* ===== function agendaUpperTimeMinutes ===== */
function agendaUpperTimeMinutes(value,fallback=7){
  const m=String(value||'').match(/(\d+(?:\.\d+)?)\s*[-–—]\s*(\d+(?:\.\d+)?)/);
  if(m)return Math.max(1,Math.ceil(Number(m[2])));
  const one=String(value||'').match(/\d+(?:\.\d+)?/);
  return one?Math.max(1,Math.ceil(Number(one[0]))):fallback;
}

/* ===== function agendaPlannedTopicsCount ===== */
function agendaPlannedTopicsCount(record){
  const n=Number(record?.tableTopicsPlannedSpeakers);
  return Number.isFinite(n)&&n>=1?Math.min(30,Math.floor(n)):6;
}

/* ===== function agendaPreparedMinutes ===== */
function agendaPreparedMinutes(record,speakers){
  const list=speakers||agendaTemplateSpeakers(record,agendaTemplateConfig(record).speakerSlots);
  return list.length?list.reduce((n,sp)=>n+agendaUpperTimeMinutes(sp.time,7)+2,0):15;
}

/* ===== function agendaSpeechEvaluationMinutes ===== */
function agendaSpeechEvaluationMinutes(record,speakers){
  const list=speakers||agendaTemplateSpeakers(record,agendaTemplateConfig(record).speakerSlots);
  return Math.ceil(list.length*AGENDA_EVALUATION_SLOT_MINUTES); // 3.5 per evaluator + 1-minute buffer, rounded up for whole-minute schedule
}

/* ===== function agendaTableTopicsMinutes ===== */
function agendaTableTopicsMinutes(record){return 3+4*agendaPlannedTopicsCount(record);}

/* ===== function agendaTimerReportMinutes ===== */
function agendaTimerReportMinutes(record){const v=agendaPrintValue(record?.roles?.timer);return v&&!agendaIsPlaceholder(v)?1:0;}

/* ===== function agendaGeRoleReportMinutes ===== */
function agendaGeRoleReportMinutes(record,role){
  const v=agendaPrintValue(record?.roles?.[role]);
  if(!v||agendaIsPlaceholder(v))return 0;
  if(role==='grammarian')return AGENDA_GRAMMARIAN_REPORT_MINUTES;
  if(role==='ahCounter')return AGENDA_AH_COUNTER_REPORT_MINUTES;
  return 0;
}

/* ===== function agendaGeSupportMinutes ===== */
function agendaGeSupportMinutes(record){
  return agendaGeRoleReportMinutes(record,'grammarian')+agendaGeRoleReportMinutes(record,'ahCounter');
}

/* ===== function agendaGeSessionMinutes ===== */
function agendaGeSessionMinutes(record){
  return agendaTteMinutesV407(record)+agendaGeSupportMinutes(record)+agendaTimerReportMinutes(record)+AGENDA_GE_TEAM_BUFFER_MINUTES+AGENDA_GE_REPORT_MINUTES;
}

/* ===== function agendaBreakMinutes ===== */
function agendaBreakMinutes(record){
  const raw=record?.breakDurationMinutes;
  if(raw==null||String(raw).trim()==='')return 10;
  const n=Number(raw);
  return Number.isFinite(n)?Math.max(1,Math.min(60,Math.round(n))):10;
}

/* ===== function agendaMeetingFlowEditorSummary ===== */
function agendaMeetingFlowEditorSummary(){
  const sel=document.getElementById('agendaEditFlow'),count=document.getElementById('agendaEditTopicsCount'),breakInput=document.getElementById('agendaEditBreakMinutes'),el=document.getElementById('agendaFlowDurationHint');
  if(typeof agendaRefreshMeetingFlowCardsV448==='function')agendaRefreshMeetingFlowCardsV448();
  if(!el)return;
  const record=(typeof communityAgendaCurrentRecord==='function'?communityAgendaCurrentRecord():null)||{};
  const speakers=(record.speakers||[]);
  const planned=Math.max(1,Math.min(30,parseInt(count?.value,10)||6));
  const prepared=speakers.length?speakers.reduce((a,sp)=>a+agendaUpperTimeMinutes(sp.time,7)+2,0):15;
  const evaluations=Math.ceil(speakers.length*AGENDA_EVALUATION_SLOT_MINUTES);
  const breakDuration=agendaBreakMinutes({breakDurationMinutes:breakInput?.value});
  const liveTte=document.getElementById('agendaEditTte')?.value||record?.roles?.tableTopicsEvaluator||'';
  // The BSC PDF consolidates all GE-family reports into a single 15-minute block.
  const geMinutes=agendaVisualStyle(record)==='bsc'?15:agendaGeSessionMinutes({...record,roles:{...(record.roles||{}),tableTopicsEvaluator:liveTte}});
  const flowLabel=agendaMeetingFlowLabelV448(sel?.value||AGENDA_FLOW_A);
  el.textContent=`Current order · ${flowLabel} · Estimated durations · Speeches ${prepared} mins · Speech Evaluations ${evaluations} mins · Table Topics ${3+4*planned} mins · Break ${breakDuration} mins · GE Session ${geMinutes} mins`;
}

/* ===== function agendaHasTteV407 ===== */
function agendaHasTteV407(record){
  const value=agendaPrintValue(record?.roles?.tableTopicsEvaluator);
  return !!value && !agendaIsPlaceholder(value);
}

/* ===== function agendaTteMinutesV407 ===== */
function agendaTteMinutesV407(record){return agendaHasTteV407(record)?5:0;}

/* ===== function agendaSupportListV407 ===== */
function agendaSupportListV407(record){
  const r=record?.roles||{};
  return [['Documentation',r.documentation],['Registration',r.registration],['Befriend Guests',r.guestGreeter]]
    .filter(([,value])=>{
      const name=agendaPrintValue(value);
      return !!name&&!agendaIsPlaceholder(name)&&!/^(?:unassigned|not assigned|none|n\/?a|nil)$/i.test(name.trim());
    });
}

/* ===== function agendaSupportSidebarV407 ===== */
function agendaSupportSidebarV407(record,options={}){
  // Leave missing roles out, and hide the entire support card if none are assigned.
  const entries=agendaSupportListV407(record);
  if(!entries.length)return '';
  const isBsc=options.bsc===true;
  const bscLabels={Documentation:'documentation',Registration:'registration','Befriend Guests':'befriend guest'};
  return `<div class="agenda-support-v407${isBsc?' agenda-support-bsc-v456':''}"><div class="agenda-support-title-v407">Meeting support</div>${entries.map(([role,value])=>`<div class="agenda-support-row-v407"><span>${esc(isBsc?(bscLabels[role]||role.toLowerCase()):(role==='Befriend Guests'?'Befriend Guest':role))}</span><b>${esc(agendaMeetingPersonName(value,record)||agendaPrintValue(value))}</b></div>`).join('')}</div>`;
}

/* ===== function agendaMeetingRenderRoles ===== */
function agendaMeetingRenderRoles(record){
  const original=record?.roles||{};
  return {...original,
    president:agendaPrintValue(original.actingPresident)||original.president||'',
    saa:agendaPrintValue(original.actingSaa)||original.saa||''};
}

/* ===== function agendaSectionModel ===== */
function agendaSectionModel(record){
  let cursor=agendaStartMinutes(record);
  const out=[];
  const add=(title,duration,detail,kind='section')=>{out.push({time:agendaTimeLabel(cursor),title,detail,kind,duration});cursor+=duration;};
  const r=agendaMeetingRenderRoles(record),speakers=agendaTemplateSpeakers(record,agendaTemplateConfig(record).speakerSlots);
  add('Opening',15,[r.saa&&`SAA: ${r.saa}`,r.president&&`President: ${r.president}`,r.tom&&`TOM: ${r.tom}`,r.ge&&`GE: ${r.ge}`].filter(Boolean).join(' · '));
  if(record.education)add('Education Session',Math.max(10,agendaUpperTimeMinutes(record.education.time,15)),[record.education.speaker,record.education.title].filter(Boolean).join(' · '),'education');
  const prepared=()=>add('Prepared Speeches',agendaPreparedMinutes(record,speakers)+agendaTimerReportMinutes(record),`${speakers.length} prepared speaker${speakers.length===1?'':'s'}`,'speeches');
  const evals=()=>add('Speech Evaluations',agendaSpeechEvaluationMinutes(record,speakers)+agendaTimerReportMinutes(record),speakers.map(sp=>`${sp.name||'Speaker'} → ${sp.evaluator||'TBA'}`).join(' · '),'evaluation');
  const topics=()=>add('Table Topics',agendaTableTopicsMinutes(record)+agendaTimerReportMinutes(record),`${agendaPlannedTopicsCount(record)} planned speakers`,'topics');
  const breakTime=()=>add(`BREAK · ${agendaBreakMinutes(record)} mins`,agendaBreakMinutes(record),r.saa?`SAA: ${r.saa}`:'','break');
  const ge=()=>add('General Evaluation (GE) Session',agendaGeSessionMinutes(record),[r.ge&&`GE: ${r.ge}`,agendaHasTteV407(record)&&`TTE: ${r.tableTopicsEvaluator} (5 min)`,r.grammarian&&`Grammarian: ${r.grammarian}`,r.ahCounter&&`Ah Counter: ${r.ahCounter}`,r.timer&&`Timer: ${r.timer}`].filter(Boolean).join(' · '),'ge');
  agendaMeetingFlowStages(record).forEach(stage=>{if(stage==='prepared')prepared();else if(stage==='speechEval')evals();else if(stage==='break')breakTime();else if(stage==='topics')topics();else if(stage==='ge')ge();});
  add('Final Session',5,[r.ballotCounter&&`Ballot Counter: ${r.ballotCounter}`,r.president&&`Closing: ${r.president}`].filter(Boolean).join(' · '));
  return out;
}

/* ===== function communityAgendaCurrentRecord ===== */
function communityAgendaCurrentRecord() {
  if (activeMeetingIdV725 === undefined) activeMeetingIdV725 = savedMeetingV725()?.id ?? null;
  const legacy = db.ui?.sharedMeetingContext;
  const id = activeMeetingIdV725 ?? (legacy?.source === 'agenda' ? legacy.agendaRecordId : '');
  if (!id) return null;
  const record = agendaStore().find(r => r.id === id);
  return record && meetingClubAllowedV725(record.clubNumber) ? record : null;
}

/* ===== function selectCommunityAgendaMeeting ===== */
function selectCommunityAgendaMeeting(id) {
  const record = id ? agendaStore().find(r => r.id === id) : null;
  if (id && (!record || !meetingClubAllowedV725(record.clubNumber))) return false;
  if (id !== communityAgendaCurrentRecord()?.id &&
      window.hdgV725?.confirmTimer(() => selectCommunityAgendaMeeting(id))) return false;

  const previousId = activeMeetingIdV725;
  const previousClub = communityAgendaCurrentRecord()?.clubNumber;
  agendaClubOptions();
  const clubSelect = $('agendaImportClub');
  if (record && clubSelect) {
    const option = [...clubSelect.options].find(o => normalized(o.value) === normalized(record.clubNumber));
    if (!option) return false;
    clubSelect.value = option.value;
    if (normalized(previousClub) !== normalized(record.clubNumber)) agendaVisualStyleChoice = 'auto';
    const club = (db.clubs || []).find(c => normalized(c.number) === normalized(record.clubNumber));
    if (club) agendaRefreshRecordClubData(record, club);
  }

  // Populate the options first. The exact ID survives even while the club filter is browsing elsewhere.
  agendaRefreshMemberDatalist(clubSelect?.value || '');
  populateAgendaMeetingOptionsV725(record?.id || '');
  activeMeetingIdV725 = record?.id || '';
  rememberMeetingV725(record);
  if (previousId !== activeMeetingIdV725) {
    meetingBallotTogglePrivateResults(false);
    meetingTimerResetState(record);
  }
  renderCommunityAgendaRecord();
  window.refreshAgendaTemplateLibraryV371?.();
  return true;
}

/* ===== function populateAgendaMeetingOptionsV725 ===== */
function populateAgendaMeetingOptionsV725(id) {
  const select = $('agendaMeetingSelect');
  if (!select) return;
  const clubNumber = $('agendaImportClub')?.value || '';
  const records = agendaStore()
    .filter(r => normalized(r.clubNumber) === normalized(clubNumber))
    .sort((a, b) => String(b.meetingDate || '').localeCompare(String(a.meetingDate || '')));
  select.innerHTML = '<option value="">Choose a saved meeting</option>' + records.map(r =>
    `<option value="${esc(r.id)}">${esc(agendaPrettyDate(r.meetingDate))} · ${esc(r.clubName || 'Meeting')}</option>`
  ).join('');
  select.value = records.some(r => r.id === id) ? id : '';
}

/* ===== function renderCommunityAgendaPrototype ===== */
function renderCommunityAgendaPrototype(keepClubFilter = false) {
  agendaClubOptions();
  const club = $('agendaImportClub');
  const record = communityAgendaCurrentRecord();
  if (club && !club.value && !keepClubFilter && !meetingClubFilterTouchedV725) {
    const number = record?.clubNumber || savedMeetingV725()?.club || '';
    const option = [...club.options].find(o => normalized(o.value) === normalized(number));
    if (option) club.value = option.value;
  }
  agendaRefreshMemberDatalist(record?.clubNumber || club?.value || '');
  populateAgendaMeetingOptionsV725(record?.id || '');
  renderCommunityAgendaRecord();
  renderMeetingToolsMeetingSelector();
}

/* ===== function agendaSafeValue ===== */
function agendaSafeValue(value,fallback='TBA'){
  return agendaIsPlaceholder(value)?fallback:String(value).trim();
}

/* ===== function agendaPrintValue ===== */
function agendaPrintValue(value){
  return agendaIsPlaceholder(value)?'':String(value).trim();
}

/* ===== function agendaClubNumberDisplay ===== */
function agendaClubNumberDisplay(value){
  const raw=String(value||'').replace(/\D/g,'').replace(/^0+(?=\d)/,'');
  return raw||'—';
}

/* ===== function agendaTermLabel ===== */
function agendaTermLabel(record){
  const d=new Date(`${record.meetingDate||new Date().toISOString().slice(0,10)}T12:00:00`);
  if(isNaN(d))return '2026 - 2027';
  const y=d.getFullYear(),m=d.getMonth()+1;
  return m>=7?`${y} - ${y+1}`:`${y-1} - ${y}`;
}

/* ===== function agendaPrettyDateLong ===== */
function agendaPrettyDateLong(iso){
  if(!iso)return 'Date TBA';
  const d=new Date(`${iso}T12:00:00`);
  return isNaN(d)?iso:d.toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'});
}

/* ===== function agendaTemplateConfig ===== */
function agendaTemplateConfig(record){
  const key=agendaTemplateKey(record.template);
  const t=AGENDA_TEMPLATES[key]||AGENDA_TEMPLATES.regular4;
  return {key,label:t.label,speakerSlots:t.speakerSlots||4,education:!!t.education,installation:!!t.installation,marathon:!!t.marathon};
}

/* ===== function agendaTemplateSpeakers ===== */
function agendaTemplateSpeakers(record,count){
  return (record.speakers||[])
    .filter(s=>s&&(s.name||s.title||s.pathway||s.projectNum||s.projectName||s.evaluator))
    .slice(0,count);
}

/* ===== function agendaVenueLinesV417 ===== */
function agendaVenueLinesV417(record, fallback=''){
  const venue=agendaPrintValue(record?.venue)||agendaPrintValue(fallback);
  if(/senjadibali\s*sanur|senjadi\s*bali\s*sanur/i.test(venue) || /senjadibali\s*sanur|senjadi\s*bali\s*sanur/i.test(String(fallback||''))){
    return ['Senjadibali Sanur','Bypass Ngurah Rai 385','Sanur, Bali'];
  }
  return String(venue||'').split(/\s*(?:\n|·|\|)\s*/).map(v=>v.trim()).filter(Boolean);
}

/* ===== function agendaVenueLinesHTMLV417 ===== */
function agendaVenueLinesHTMLV417(record, fallback=''){
  return agendaVenueLinesV417(record,fallback).map((line,i)=>`<span class="agenda-venue-line-v417 ${i===0?'is-name':''}">${esc(line)}</span>`).join('');
}

/* ===== function agendaPrintZoneFreeV417 ===== */
function agendaPrintZoneFreeV417(value){
  return String(value||'').replace(/\s*(?:\s*[·|,]\s*)?\b(?:WIB|WITA|WIT)\b\s*/gi,' ').replace(/\s{2,}/g,' ').trim();
}

/* ===== function agendaBtcSidebarPair ===== */
function agendaBtcSidebarPair(label,value){
  if(!value||agendaIsPlaceholder(value))return '';
  return `<div class="btc-side-pair"><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`;
}

/* ===== function agendaFormalMemberName ===== */
function agendaFormalMemberName(value,clubNumber=''){
  const raw=agendaPrintValue(value);
  if(!raw)return '';
  const hit=resolveMemberIdentity(raw,clubNumber);
  return hit?.canonicalName||raw;
}

/* ===== function agendaBtcSidebar ===== */
function agendaBtcSidebar(record){
  const ex=record.exco||{},r=record.roles||{};
  const venueLines=agendaVenueLinesV417(record).slice(0,3);
  const area=record.area?`Area ${record.area}`:'Area —';
  const w=record.wordOfDay||{};
  const officers=[
    ['Club President',agendaFormalMemberName(ex.president,record.clubNumber)],
    ['VP Education',agendaFormalMemberName(ex.vpEducation,record.clubNumber)],
    ['VP Membership',agendaFormalMemberName(ex.vpMembership,record.clubNumber)],
    ['VP Public Relations',agendaFormalMemberName(ex.vpPr,record.clubNumber)],
    ['Secretary',agendaFormalMemberName(ex.secretary,record.clubNumber)],
    ['Treasurer',agendaFormalMemberName(ex.treasurer,record.clubNumber)],
    ['Sergeant of Arms',agendaFormalMemberName(ex.saa,record.clubNumber)],
    ['Immediate Past President',agendaFormalMemberName(ex.immediatePastPresident,record.clubNumber)]
  ];
  return `<aside class="btc-agenda-sidebar">
    <div class="btc-logo-wrap"><img src="${agendaToastmastersLogoUrl()}" onerror="if(!this.dataset.officialGlobeSvgFallback){this.dataset.officialGlobeSvgFallback='1';this.src=window.AGENDA_OFFICIAL_GLOBE_SVG_V372;}" alt="Toastmasters International"></div>
    <div class="btc-side-id"><strong>Club #${esc(agendaClubNumberDisplay(record.clubNumber))}</strong><span>District 87 · Division G · ${esc(area)}</span></div>
    <div class="btc-wod ${agendaPrintValue(w.word)?'':'is-empty'}"><span>Word of the Day</span><strong>${esc(agendaPrintValue(w.word))}</strong>${agendaPrintValue(w.pronunciation)?`<em>${esc(agendaPrintValue(w.pronunciation))}</em>`:''}${agendaPrintValue(w.definition)?`<p>${esc(agendaPrintValue(w.definition))}</p>`:''}</div>
    <div class="btc-side-head btc-exco-heading-v417">EXECUTIVE COMMITTEE<small>${esc(agendaTermLabel(record))}</small></div>
    <div class="btc-side-list">${officers.map(([l,v])=>agendaBtcSidebarPair(l,v)).join('')}</div>
    <div class="btc-side-head">Meeting Venue</div>
    <div class="btc-venue">${venueLines.map((v,i)=>i===0?`<strong>${esc(v)}</strong>`:`<span>${esc(v)}</span>`).join('')}</div>
    <div class="btc-side-head btc-next-head agenda-next-meeting-v417">NEXT MEETING<small>${esc(record.nextMeetingDate?agendaPrettyDateLong(record.nextMeetingDate):'To be announced')}</small></div>
    ${agendaSupportSidebarV407(record)}
  </aside>`;
}

/* ===== function agendaBtcSection ===== */
function agendaBtcSection(time,title,rightLabel='Toastmasters In-Charge',kind='blue'){
  return `<div class="btc-program-row btc-section ${kind==='red'?'is-red':''}"><div class="btc-time">${esc(time||'')}</div><div class="btc-program">${esc(title)}</div><div class="btc-person">${esc(rightLabel||'')}</div></div>`;
}

/* ===== function agendaBtcRow ===== */
function agendaBtcRow(length,program,person='',opts={}){
  return `<div class="btc-program-row btc-detail ${opts.className||''}"><div class="btc-length">${esc(length||'')}${opts.reportMinutes?`<small class="btc-ge-report-duration-v423">${esc(String(opts.reportMinutes))} mins</small>`:''}</div><div class="btc-program">${program}</div><div class="btc-person">${person?esc(person):''}</div></div>`;
}

/* ===== function agendaBtcTimer ===== */
function agendaBtcTimer(name){
  return agendaBtcRow('',`<div class="btc-timer-line"><span>Timer's Report</span></div>`,agendaSafeValue(name,''),{className:'btc-timer-row'});
}

/* ===== function agendaTimeRangeDisplayV415 ===== */
function agendaTimeRangeDisplayV415(v){return String(v||'').replace(/\bminutes\b/gi,'mins');}

/* ===== function agendaBtcSpeechRows ===== */
function agendaBtcSpeechRows(sp,i,totalSlots,record){
  const title=agendaPrintValue(sp.title);
  const speaker=agendaMeetingPersonName(sp.name,record,{memberKey:sp.memberKey});
  const pathway=agendaPrintValue(pathwayDisplayName(sp.pathway));
  const proj=[sp.projectNum,sp.projectName].filter(v=>agendaPrintValue(v));
  const project=proj.length?proj.map(v=>esc(agendaPrintValue(v))).join(' · '):'';
  const time=agendaTimeRangeDisplayV415(agendaPrintValue(sp.time)||'5 - 7 mins');
  const mainTitle=title||'Prepared Speech';
  let rows=agendaBtcRow(i===1?`${agendaPreparedMinutes(record,agendaTemplateSpeakers(record,totalSlots))}'`:'',`<div class="btc-speech"><strong>${esc(mainTitle)}</strong><span>${esc(time)}</span></div>`,speaker,{className:'btc-speech-row'});
  if(pathway||project)rows+=agendaBtcRow('',`<div class="btc-speech-meta"><span>${esc(pathway)}</span><b>${project}</b></div>`,'',{className:'btc-speech-meta-row'});
  return rows;
}

/* ===== function agendaBtcEducationRows ===== */
function agendaBtcEducationRows(record){
  const e=record.education||{};
  const rawSpeaker=String(e.speaker||'').trim();
  let displaySpeaker=agendaMeetingPersonName(e.speaker,record);
  if(/\bDTM\b/i.test(rawSpeaker)){
    displaySpeaker='DTM '+String(displaySpeaker||rawSpeaker).replace(/\b(?:DTM|TM)\b[.,]?/gi,'').replace(/\s+/g,' ').trim();
  }
  return `${agendaBtcRow(`${Math.max(10,agendaUpperTimeMinutes(e.time,15))}'`,`<div class="btc-speech"><strong>${esc(agendaPrintValue(e.title)||'Education Session')}</strong><span>${esc(agendaTimeRangeDisplayV415(agendaPrintValue(e.time)||'15 mins'))}</span></div>`,displaySpeaker,{className:'btc-education-row'})}${agendaPrintValue(e.description)?agendaBtcRow('',`<span class="btc-subline">${esc(agendaPrintValue(e.description))}</span>`,''):''}`;
}

/* ===== function agendaBtcProgram ===== */
function agendaBtcProgram(record){
  const r=agendaMeetingRenderRoles(record),cfg=agendaTemplateConfig(record),speakers=agendaTemplateSpeakers(record,cfg.speakerSlots);
  const person=v=>agendaPresentationPerson(v,record),pv=v=>agendaPrintValue(v);
  let cursor=agendaStartMinutes(record),html='';
  const section=(title,right='Toastmasters in Charge',kind='blue')=>agendaBtcSection(agendaTimeLabel(cursor),title,right,kind);
  const row=(mins,title,who='',style='')=>{html+=agendaBtcRow(`${mins}'`,title,who,{className:style});cursor+=mins;};
  html+=section('Program');
  row(1,`<strong>Meeting called to order by ${record.roles?.actingSaa?'Acting SAA':'Sergeant at Arms (SAA)'}</strong>`,person(r.saa));
  row(4,`<strong>Opening remarks by ${record.roles?.actingPresident?'Acting President':'President (PREZ)'}</strong>`,person(r.president));
  html+=section('Opening Session');
  row(5,'<strong>Toastmaster of the Meeting (TOM) · Welcome and theme</strong>',person(r.tom));
  row(1,'<strong>General Evaluator (GE) · Introduction of the evaluation team</strong>',person(r.ge));
  [['Grammarian',r.grammarian],['Ah Counter',r.ahCounter],['Timer',r.timer],['Ballot Counter',r.ballotCounter]].forEach(([label,v])=>{if(person(v))row(1,`<span class="btc-subline">${esc(label)}</span>`,person(v));else cursor+=1;});
  if(cfg.education&&record.education){html+=section('Education Session','Speaker');html+=agendaBtcEducationRows(record);cursor+=Math.max(10,agendaUpperTimeMinutes(record.education.time,15));}
  if(cfg.installation){html+=section('Club Officer Installation');row(15,'<strong>Club Officer Installation / Special Ceremony</strong>',person(r.president||r.tom));}
  const prepared=()=>{
    html+=section(cfg.marathon?'Speech Marathon':'Prepared Speech Session','Speaker');
    html+=agendaBtcRow('','<span class="btc-cue-v552">TOM introduces the prepared speakers</span>');
    if(speakers.length)speakers.forEach((sp,i)=>{html+=agendaBtcSpeechRows(sp,i+1,speakers.length,record);});
    else html+=agendaBtcRow('','<span class="btc-subline">Speaker lineup pending</span>');
    html+=agendaBtcRow("1'","<div class=\"btc-timer-line\"><span>Timer’s Report – Prepared Speeches</span></div>",person(r.timer)||'Timer TBA',{className:'btc-timer-row'});cursor+=agendaPreparedMinutes(record,speakers)+1;
  };
  const evaluations=(insideGe=false)=>{
    if(!insideGe)html+=section('Speech Evaluation','Evaluator');
    html+=agendaBtcRow('', '<span class="btc-cue-v552">TOM invites the speech evaluators · 2–3 minutes each</span>');
    if(speakers.length)speakers.forEach((sp,i)=>{
      const speaker=person(sp.name)||`Speaker ${i+1}`,evaluator=person(sp.evaluator);
      html+=agendaBtcRow(i===0?`${agendaSpeechEvaluationMinutes(record,speakers)}'`:'',`<span class="btc-subline"><b>Speech evaluation ${i+1}</b> · ${esc(speaker)}</span>`,evaluator);
    });
    else html+=agendaBtcRow('','<span class="btc-subline">Evaluation lineup follows confirmed speakers</span>');
    html+=agendaBtcRow("1'","<div class=\"btc-timer-line\"><span>Timer’s Report – Speech Evaluations</span></div>",person(r.timer)||'Timer TBA',{className:'btc-timer-row'});cursor+=agendaSpeechEvaluationMinutes(record,speakers)+1;
  };
  const breakSession=()=>{const mins=agendaBreakMinutes(record);html+=section('Intermission & Group Photo','SAA','red');row(mins,'<div><strong>Break & group photo</strong><span class="btc-cue-v552 btc-cue-block-v552">SAA reconvenes the meeting and welcomes back the TOM</span></div>',person(r.saa),'btc-after-break');};
  const topics=()=>{if(cfg.marathon)return;const n=agendaPlannedTopicsCount(record),mins=agendaTableTopicsMinutes(record);html+=section('Table Topics Session','Toastmasters In-Charge');html+=agendaBtcRow('', '<span class="btc-cue-v552">TOM introduces the Table Topics Master (TTM)</span>');html+=agendaBtcRow(`${mins}'`,`<div><strong>Table Topics · Introduction and impromptu speeches</strong><span class="btc-cue-v552 btc-cue-block-v552">${n} planned speaker${n===1?'':'s'} · 1–2 minutes each</span></div>`,person(r.ttm));html+=agendaBtcRow("1'","<div class=\"btc-timer-line\"><span>Timer’s Report – Table Topics</span></div>",person(r.timer)||'Timer TBA',{className:'btc-timer-row'});cursor+=mins+1;};
  const geReports=()=>{
    if(agendaHasTteV407(record)){
      html+=agendaBtcRow(agendaTteMinutesV407(record)+"'",'<strong>Table Topics Evaluator’s Report</strong>',person(r.tableTopicsEvaluator),{className:'btc-ge-timed-row-v419'});
      cursor+=agendaTteMinutesV407(record);
    }
    if(agendaGeRoleReportMinutes(record,'grammarian')){
      html+=agendaBtcRow(AGENDA_GRAMMARIAN_REPORT_MINUTES+"'",'<strong>Grammarian’s Report</strong>',person(r.grammarian),{className:'btc-ge-timed-row-v419'});
      cursor+=AGENDA_GRAMMARIAN_REPORT_MINUTES;
    }
    if(agendaGeRoleReportMinutes(record,'ahCounter')){
      html+=agendaBtcRow(AGENDA_AH_COUNTER_REPORT_MINUTES+"'",'<strong>Ah Counter’s Report</strong>',person(r.ahCounter),{className:'btc-ge-timed-row-v419'});
      cursor+=AGENDA_AH_COUNTER_REPORT_MINUTES;
    }
    cursor+=AGENDA_GE_TEAM_BUFFER_MINUTES; // GE team handover; counted, not printed
    html+=agendaBtcRow(AGENDA_GE_REPORT_MINUTES+"'","<strong>General Evaluator’s Report</strong>",person(r.ge),{className:'btc-ge-timed-row-v419'});
    cursor+=AGENDA_GE_REPORT_MINUTES;
  };
  const ge=()=>{html+=section('General Evaluation','GE Team');geReports();};
  agendaMeetingFlowStages(record).forEach(stage=>{if(stage==='prepared')prepared();else if(stage==='speechEval')evaluations();else if(stage==='break'&&!cfg.marathon)breakSession();else if(stage==='topics')topics();else if(stage==='ge')ge();});
  html+=section('Final Session');
  row(5,'<strong>Ballot Counter announces the favourites · Hall of Fame</strong>',person(r.ballotCounter));
  html+=agendaBtcRow('', '<span class="btc-cue-v552">TOM invites the President to close the meeting</span>',person(r.tom));
  row(5,'<div><strong>Guest comments & announcements</strong><span class="btc-cue-v552 btc-cue-block-v552">President’s closing remarks</span></div>',person(r.president));
  html+=agendaBtcRow(agendaTimeLabel(cursor),'<strong>Meeting Adjourned</strong>',person(r.president),{className:'btc-adjourned-row'});
  html+=`<div class="btc-core btc-core-single-v457"><span>Toastmasters Core Values : RISE (Respect, Integrity, Service, Excellence)</span></div>`;
  return html;
}

/* ===== function agendaThemeCopyV462 ===== */
function agendaThemeCopyV462(raw,fallback='Regular Meeting'){
  const parts=agendaThemePartsV424(agendaPrintValue(raw));
  return `<span class="agenda-theme-title-v462">${esc(parts.title||fallback)}</span>${parts.hasSubtitle?`<span class="agenda-theme-subtitle-v462">${esc(parts.subtitle)}</span>`:''}`;
}

/* ===== function agendaBtcA4HTML ===== */
function agendaBtcA4HTML(record){
  const cfg=agendaTemplateConfig(record);
  return `<article class="agenda-a4-page btc-agenda-page template-${esc(cfg.key)}" data-a4-template="${esc(cfg.key)}">
    <div class="btc-agenda-sheet">
      ${agendaBtcSidebar(record)}
      <div class="btc-agenda-gutter" aria-hidden="true"></div>
      <section class="btc-agenda-main">
        <div class="btc-agenda-title">${esc(record.clubName||'Toastmasters Club')}</div>
        <div class="btc-theme-line"><span>Theme:</span><strong class="btc-theme-copy-v462">${agendaThemeCopyV462(record.theme)}</strong><time>${esc(record.meetingDate?agendaPrettyDateLong(record.meetingDate):'')}</time></div>
        <div class="btc-program-table">${agendaBtcProgram(record)}</div>
      </section>
    </div>
  </article>`;
}

/* ===== function agendaFormalCredentialName ===== */
function agendaFormalCredentialName(value,clubNumber=''){
  const raw=agendaPrintValue(value);if(!raw)return '';
  const hit=resolveMemberIdentity(raw,clubNumber);
  if(!hit)return raw;
  return `${hit.canonicalName}${memberIsDTM(hit.member)?', DTM':''}`;
}

/* ===== function agendaBscExco ===== */
function agendaBscExco(record){
  const ex=record.exco||{};
  return [
    ['club president',agendaFormalCredentialName(ex.president,record.clubNumber)],
    ['vp education',agendaFormalCredentialName(ex.vpEducation,record.clubNumber)],
    ['vp membership',agendaFormalCredentialName(ex.vpMembership,record.clubNumber)],
    ['vp public relations',agendaFormalCredentialName(ex.vpPr,record.clubNumber)],
    ['secretary',agendaFormalCredentialName(ex.secretary,record.clubNumber)],
    ['treasurer',agendaFormalCredentialName(ex.treasurer,record.clubNumber)],
    ['sergeant of arms',agendaFormalCredentialName(ex.saa,record.clubNumber)],
    ['club support','Alex Rivera Yang']
  ].filter(([,v])=>v);
}

/* ===== function agendaBscSpeakerList ===== */
function agendaBscSpeakerList(record){
  const speakers=(record.speakers||[]).filter(s=>agendaPrintValue(s.name));
  if(!speakers.length)return '<div class="bsc-role-lines"><span>Prepared speaker lineup pending</span></div>';
  return `<div class="bsc-speech-list">${speakers.map((s,i)=>{
    const speaker=agendaMeetingPersonName(s.name,record,{memberKey:s.memberKey})||agendaPrintValue(s.name);
    // BSC PDF intentionally also shows each evaluator beside the prepared speaker.
    // This is a BSC-only editorial exception; the evaluations remain in their own section.
    const project=[agendaPrintValue(s.projectName),agendaPrintValue(s.projectNum)?`(${agendaPrintValue(s.projectNum)})`:'' ].filter(Boolean).join(' ');
    const evaluator=agendaMeetingPersonName(s.evaluator,record)||agendaPrintValue(s.evaluator)||'';
    return `<div class="bsc-speech-item"><div class="bsc-speech-main"><strong>${i+1}. ${esc(speaker)}</strong>${s.title?` <span>– ${esc(s.title)}</span>`:''}${project||s.time?`<small>${esc([agendaTimeRangeDisplayV415(s.time),project].filter(Boolean).join(' · '))}</small>`:''}</div><div class="bsc-speech-eval">${evaluator?`evaluator ${esc(evaluator)}`:''}</div></div>`;
  }).join('')}</div>`;
}

/* ===== function agendaBscEvaluationList ===== */
function agendaBscEvaluationList(record){
  const speakers=(record.speakers||[]).filter(s=>agendaPrintValue(s.name));
  return `<div class="bsc-eval-list">${speakers.map(s=>{
    const evaluator=agendaMeetingPersonName(s.evaluator,record)||agendaPrintValue(s.evaluator)||'—';
    const speaker=agendaMeetingPersonName(s.name,record,{memberKey:s.memberKey})||agendaPrintValue(s.name)||'—';
    return `<div class="bsc-eval-line"><strong>${esc(evaluator)}</strong><span>evaluating ${esc(speaker)}</span></div>`;
  }).join('')}</div>`;
}

/* ===== function agendaBscRow ===== */
function agendaBscRow(time,duration,main,label='',className=''){
  // BSC's adjournment clock deliberately uses two lines, without allowing
  // the time to break inside '9:06 PM'. No other template or row is affected.
  const isAdjournment=String(className).split(/\s+/).includes('is-bsc-adjourned-v442');
  const clock=String(time||'').replace(/^by\s+/i,'').trim();
  const timeMarkup=isAdjournment&&/^by\s+/i.test(String(time||''))
    ? `<span class="bsc-adjourned-by-v452">by</span><strong class="bsc-adjourned-clock-v452">${esc(clock)}</strong>`
    : `<strong>${esc(time||'')}</strong>`;
  return `<div class="bsc-row ${className}"><div class="bsc-row-time">${timeMarkup}${duration?`<small>${esc(duration)}</small>`:''}</div><div class="bsc-row-main">${main}</div>${label?`<div class="bsc-row-label">${esc(label)}</div>`:''}</div>`;
}

/* ===== function agendaBscProgram ===== */
function agendaBscProgram(record){
  const r=agendaMeetingRenderRoles(record),speakers=(record.speakers||[]).filter(s=>agendaPrintValue(s.name));
  let cursor=agendaStartMinutes(record),html='';
  const person=v=>agendaMeetingPersonName(v,record)||agendaPrintValue(v)||'';
  const add=(mins,title,label='',extra='')=>{html+=agendaBscRow(agendaTimeLabel(cursor),`${mins} mins`,title,label,extra);cursor+=mins;};
  html+=agendaBscRow(agendaTimeLabel(cursor-30),'','Registration opens & networking');
  add(2,`<strong>Call to action by Sergeant of Arms</strong>${person(r.saa)?`<small>by ${esc(person(r.saa))}</small>`:''}`,'SAA');
  add(3,`<strong>Greetings from Leadership Team</strong>${person(r.president)?`<small>by ${esc(person(r.president))}</small>`:''}`,'Intro');
  add(5,`<strong>Toastmasters Introduction & Break the Ice</strong>${person(r.tom)?`<small>by ${esc(person(r.tom))}</small>`:''}`,'TOM');
  add(5,`<strong>General Evaluation Team</strong><div class="bsc-role-lines">${[['GE',r.ge],['Timer',r.timer],['Grammarian',r.grammarian],['Ah Counter',r.ahCounter]].filter(([,v])=>person(v)).map(([l,v])=>`<span>${esc(l)} – ${esc(person(v))}</span>`).join('')}</div>`,'General Evaluation','is-tall');
  const prepared=()=>{add(agendaPreparedMinutes(record,speakers),agendaBscSpeakerList(record),'Prepared Speakers','is-speeches');cursor+=agendaTimerReportMinutes(record);};
  const speechEval=()=>{add(agendaSpeechEvaluationMinutes(record,speakers),agendaBscEvaluationList(record),'Evaluation','is-tall');cursor+=agendaTimerReportMinutes(record);};
  const breaks=()=>add(agendaBreakMinutes(record),`<strong>BREAK · ${agendaBreakMinutes(record)} mins</strong><small>Intermission</small>`,'Break','is-break-v405');
  const topics=()=>{add(agendaTableTopicsMinutes(record),`<strong>Table Topics Session</strong>${person(r.ttm)?`<small>with ${esc(person(r.ttm))}</small>`:''}`,'Table Topics™');cursor+=agendaTimerReportMinutes(record);};
  // BSC-only exception: PDF displays the entire evaluation team as ONE
  // 15-minute session, not the individual timed report rows used by BTC/STC/etc.
  // Supporting reports, handover and the GE are all included in this allocation.
  const ge=()=>{
    add(15,'<strong>General Evaluator Team Report</strong><small>by GE, Grammarian &amp; Ah Counter</small>','GE','is-bsc-combined-ge-v442');
  };
  if(record.education&&record.education.title)add(Math.max(10,agendaUpperTimeMinutes(record.education.time,15)),`<strong>${esc(record.education.title)}</strong>`,'Education');
  agendaMeetingFlowStages(record).forEach(stage=>{if(stage==='prepared')prepared();else if(stage==='speechEval')speechEval();else if(stage==='break')breaks();else if(stage==='topics')topics();else if(stage==='ge')ge();});
  add(5,`<strong>Hall of Fame</strong><small>Favorite speaker, evaluator and Table Topics speaker${person(r.ballotCounter)?` · ${esc(person(r.ballotCounter))}`:''}</small>`,'Hall of Fame');
  // No officer name is ever used as the decorative right-hand session label.
  // The PDF uses a plain adjournment row with no watermark.
  html+=agendaBscRow(`by ${agendaTimeLabel(cursor)}`,'','<strong>Meeting Adjourned</strong>','','is-bsc-adjourned-v442');
  return html;
}

/* ===== function agendaThemePartsV424 ===== */
function agendaThemePartsV424(raw){
  // The first colon separates a theme title from an optional subtitle; any other
  // colons remain in the subtitle. A colon alone is not evidence of a subtitle.
  const value=String(raw||'').trim();
  const at=value.search(/[:：]/);
  if(at>0 && at<value.length-1){
    const title=value.slice(0,at).trim(),subtitle=value.slice(at+1).trim();
    if(title&&subtitle)return {title,subtitle,hasSubtitle:true};
  }
  return {title:value,subtitle:'',hasSubtitle:false};
}

/* ===== function agendaUpdateThemeReadPillV424 ===== */
function agendaUpdateThemeReadPillV424(){
  const value=document.getElementById('agendaEditTheme')?.value||'';
  const pill=document.getElementById('agendaThemeReadPillV424');
  const note=document.getElementById('agendaThemeReadingNoteV424');
  if(!pill)return;
  const parts=agendaThemePartsV424(value);
  pill.classList.toggle('is-read',!!parts.title);
  pill.classList.toggle('has-subtitle',parts.hasSubtitle);
  pill.textContent=parts.hasSubtitle?'✓ Theme + subtitle read':parts.title?'✓ Theme read':'Optional';
  pill.title=parts.hasSubtitle?`Theme: ${parts.title}\nSubtitle: ${parts.subtitle}`:parts.title?`Theme: ${parts.title}`:'No meeting theme provided';
  if(note){note.hidden=!parts.hasSubtitle;note.textContent=parts.hasSubtitle?`Subtitle: ${parts.subtitle}`:'';note.title=parts.subtitle;}
}

/* ===== function agendaBscThemePartsV423 ===== */
function agendaBscThemePartsV423(raw){
  const value=agendaPrintValue(raw)||'Theme not set';
  return agendaThemePartsV424(value);
}

/* ===== function agendaBscA4HTML ===== */
function agendaBscA4HTML(record){
  const clubNum=agendaClubNumberDisplay(record.clubNumber);
  const exco=agendaBscExco(record);
  const area=record.area||'G3';
  const word=agendaPrintValue(record.wordOfDay?.word);
  const venue=agendaPrintValue(record.venue)||'Venue not set';
  const bscTheme=agendaBscThemePartsV423(record.theme);
  return `<article class="agenda-a4-page bsc-agenda-page" data-a4-template="bsc">
    <div class="bsc-agenda-sheet bsc-v426-sheet">
      <div class="bsc-v426-columns">
      <div class="bsc-v426-left">
      <header class="bsc-agenda-head">
        <div>
          <div class="bsc-brand-line"><img class="bsc-wordmark-logo" src="data:image/png;base64,REMOVED_IMAGE" alt="Bali Speakers Club"><div class="bsc-club-id">CLUB: ${esc(clubNum)}<br>DISTRICT 87 – DIVISION G – AREA ${esc(String(area).replace(/^G/i,''))}</div></div>
          <div class="bsc-agenda-title">meeting agenda</div>
          <div class="bsc-theme"><span>THEME:</span><div class="bsc-theme-copy-v423"><strong>${esc(bscTheme.title)}</strong>${bscTheme.subtitle?`<small>${esc(bscTheme.subtitle)}</small>`:''}</div></div>
        </div>
      </header>
      <section class="bsc-timeline">${agendaBscProgram(record)}</section>
      </div>
      <div class="bsc-v426-right">
        <div class="bsc-head-right"><img src="${agendaToastmastersLogoUrl()}" onerror="if(!this.dataset.officialGlobeSvgFallback){this.dataset.officialGlobeSvgFallback='1';this.src=window.AGENDA_OFFICIAL_GLOBE_SVG_V372;}" alt="Toastmasters International"><div class="bsc-meeting-type">regular meeting</div><div class="bsc-meeting-date">${esc(record.meetingDate?agendaPrettyDateLong(record.meetingDate):'')}</div><div class="bsc-wod">word of the day<strong>${esc(word||'—')}</strong>${agendaPrintValue(record.wordOfDay?.pronunciation)?`<span>${esc(agendaPrintValue(record.wordOfDay?.pronunciation))}</span>`:''}${agendaPrintValue(record.wordOfDay?.definition)?`<p>${esc(agendaPrintValue(record.wordOfDay?.definition))}</p>`:''}</div></div>
        <aside class="bsc-side">
          <div class="bsc-side-title">EXECUTIVE COMMITTEE<small>${esc(agendaTermLabel(record))}</small></div>
          <div class="bsc-side-card"><div class="bsc-side-officers">${exco.map(([l,v])=>`<div class="bsc-side-officer"><span>${esc(l)}</span><strong>${esc(v)}</strong></div>`).join('')}</div></div>
          <div class="bsc-side-card bsc-next-card agenda-next-meeting-v417"><span>NEXT MEETING</span><strong>${esc(record.nextMeetingDate?agendaPrettyDateLong(record.nextMeetingDate):'—')}</strong></div>
          <div class="bsc-side-card bsc-location-card"><span>meeting location:</span><div class="agenda-venue-lines-v417">${agendaVenueLinesHTMLV417(record,venue)}</div></div>
          ${agendaSupportSidebarV407(record,{bsc:true})}
          <div class="bsc-social">INSTAGRAM<strong>@BALISPEAKERSCLUB</strong></div>
        </aside>
      </div>
      </div>
      <footer class="bsc-agenda-foot">LET’S LEVEL UP TOGETHER WITH BALI SPEAKERS CLUB</footer>
    </div>
  </article>`;
}

/* ===== function agendaStcDate ===== */
function agendaStcDate(record){
  const raw=String(record?.meetingDate||'').trim();
  if(!raw)return {weekday:'DATE',day:'—',monthYear:'To be confirmed'};
  const date=new Date(`${raw}T12:00:00`);
  if(Number.isNaN(date.valueOf()))return {weekday:'DATE',day:'—',monthYear:raw};
  return {
    weekday:date.toLocaleDateString('en-GB',{weekday:'long'}),
    day:date.toLocaleDateString('en-GB',{day:'2-digit'}),
    monthYear:date.toLocaleDateString('en-GB',{month:'long',year:'numeric'})
  };
}

/* ===== function agendaStcDisplayTime ===== */
function agendaStcDisplayTime(time){
  const n=parseClockMinutes(String(time||''));
  if(n===null)return agendaPrintValue(time)||'Time to be confirmed';
  const h=Math.floor(n/60),m=n%60;
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
}

/* ===== function agendaStcAt ===== */
function agendaStcAt(minutes){
  const n=((Math.round(minutes)%1440)+1440)%1440;
  return `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
}

/* ===== function agendaStcPerson ===== */
function agendaStcPerson(value,record){
  return agendaMeetingPersonName(value,record)||agendaPrintValue(value)||'';
}

/* ===== function agendaStcRow ===== */
function agendaStcRow(t,activity,person='',options={}){
  const classes=['stc-line'];
  if(options.kind)classes.push(`is-${options.kind}`);
  if(options.extra)classes.push(options.extra);
  return `<div class="${classes.join(' ')}">
    <div class="stc-col-time">${esc(t||'')}</div>
    <div class="stc-col-activity">${activity}</div>
    <div class="stc-col-person">${person?esc(person):''}</div>
  </div>`;
}

/* ===== function agendaStcSection ===== */
function agendaStcSection(number,label){
  return `<div class="stc-session"><strong>${String(number).padStart(2,'0')} | ${esc(label.toUpperCase())}</strong></div>`;
}

/* ===== function agendaStcBody ===== */
function agendaStcBody(record){
  const r=agendaMeetingRenderRoles(record),cfg=agendaTemplateConfig(record),speakers=agendaTemplateSpeakers(record,cfg.speakerSlots);
  const pname=v=>agendaStcPerson(v,record);
  let cursor=agendaStartMinutes(record),html='',sectionNum=0;
  const add=(activity,person='',duration=0,kind='')=>{html+=agendaStcRow(agendaStcAt(cursor),activity,person,{kind});cursor+=duration;};
  const sub=(label,person='')=>{if(label||person)html+=agendaStcRow('',`<span class="stc-detail">${esc(label)}</span>`,person,{kind:'sub'});};
  const hdr=label=>{html+=agendaStcSection(++sectionNum,label);};
  const bold=s=>`<strong>${esc(s)}</strong>`;
  const registration=pname(r.registration)||pname(r.saa);
  if(registration)html+=agendaStcRow(agendaStcAt(cursor-12),bold('Welcome & Registration'),registration);
  add(bold('Toastmaster of the Meeting'),pname(r.tom)||pname(r.saa),5,'focus');sub('Opening Remarks · Introduces Theme & Guests');
  if(pname(r.president))add(bold(`${record.roles?.actingPresident?'Acting President':'Club President'} · Opening Remarks`),pname(r.president),4);
  if(cfg.installation)add(bold('Club Executive Committee Installation'),pname(r.president),10,'focus');
  if(pname(r.ge)||pname(r.timer)||pname(r.grammarian)||pname(r.ahCounter)){
    add(bold('Introducing Role Takers'),pname(r.tom)||pname(r.ge),4);
    [['General Evaluator',r.ge],['Timer',r.timer],['Ah-Counter',r.ahCounter],['Grammarian',r.grammarian],['Ballot Counter',r.ballotCounter]].forEach(([label,v])=>{if(pname(v))sub(label,pname(v));});
  }
  if(cfg.education&&record.education){hdr('Education Session');add(bold(record.education.title||'Education Session'),pname(record.education.speaker),Math.max(10,agendaUpperTimeMinutes(record.education.time,15)),'focus');}
  const prepared=()=>{hdr(cfg.marathon?'Speech Marathon':'Prepared Speech Session');
    if(!speakers.length){add(bold('Prepared Speech Session'),'',15);return;}
    speakers.forEach((sp,i)=>{
      const title=agendaPrintValue(sp.title)||`Prepared Speech ${i+1}`;
      const project=[agendaPrintValue(pathwayDisplayName(sp.pathway)),agendaPrintValue(sp.projectNum),agendaPrintValue(sp.projectName)].filter(Boolean).join(' · ');
      const details=`${i+1}. ${title}`;
      add(`<strong>${esc(details)}</strong>${project?`<div class="stc-speech-meta"><span>${esc(project)}</span></div>`:''}`,pname(sp.name),agendaUpperTimeMinutes(sp.time,7)+2,'speech');
    });if(pname(r.timer)){sub('Timer’s report for prepared speakers',pname(r.timer));cursor+=agendaTimerReportMinutes(record);}
  };
  const evals=()=>{hdr('Speech Evaluation');if(speakers.length)speakers.forEach((sp,i)=>add(bold(`Speech Evaluator ${i+1} · ${pname(sp.name)||'Prepared Speech'}`),pname(sp.evaluator),AGENDA_EVALUATION_SLOT_MINUTES,'focus'));cursor=Math.ceil(cursor);if(pname(r.timer)){sub('Timer’s report for evaluators',pname(r.timer));cursor+=agendaTimerReportMinutes(record);}};
  const br=()=>add(bold(`BREAK · ${agendaBreakMinutes(record)} mins`),pname(r.saa),agendaBreakMinutes(record),'break');
  const topics=()=>{if(cfg.marathon)return;hdr('Table Topics Session');const n=agendaPlannedTopicsCount(record);add(`<strong>Table Topics Session</strong>`,pname(r.ttm),agendaTableTopicsMinutes(record),'focus');if(pname(r.timer)){sub('Timer’s report for Table Topics',pname(r.timer));cursor+=agendaTimerReportMinutes(record);}};
  const ge=()=>{
    if(agendaHasTteV407(record))add(bold('Table Topics Evaluator’s Report'),pname(r.tableTopicsEvaluator),5,'focus');
    if(agendaGeRoleReportMinutes(record,'grammarian'))add(`${bold('Grammarian Report')}<small class="agenda-ge-duration-v423">4 mins</small>`,pname(r.grammarian),AGENDA_GRAMMARIAN_REPORT_MINUTES,'ge-report-v419');
    if(agendaGeRoleReportMinutes(record,'ahCounter'))add(`${bold('Ah-Counter Report')}<small class="agenda-ge-duration-v423">2 mins</small>`,pname(r.ahCounter),AGENDA_AH_COUNTER_REPORT_MINUTES,'ge-report-v419');
    if(pname(r.timer)){sub('Timer’s report · GE Team',pname(r.timer));cursor+=agendaTimerReportMinutes(record);}
    cursor+=AGENDA_GE_TEAM_BUFFER_MINUTES; // counted GE team transition
    add(bold('General Evaluator’s Report'),pname(r.ge),AGENDA_GE_REPORT_MINUTES,'focus');
  };
  agendaMeetingFlowStages(record).forEach(stage=>{if(stage==='prepared')prepared();else if(stage==='speechEval')evals();else if(stage==='break'&&!cfg.marathon)br();else if(stage==='topics')topics();else if(stage==='ge'){hdr('GE Team Reports');ge();}});
  if(pname(r.ballotCounter))add(bold('Awards Session'),pname(r.ballotCounter),5,'break');
  add(bold(`${record.roles?.actingPresident?'Acting President':'Club President'} · Closing`),pname(r.president),4,'focus');sub('Announcements · Guest Comments · Closing remarks');
  html+=agendaStcRow(agendaStcAt(cursor),'<strong>Meeting Adjourned</strong>',pname(r.president)||pname(r.tom),{kind:'adjourn'});
  return html;
}

/* ===== function agendaStcThemeHTMLV459 ===== */
function agendaStcThemeHTMLV459(raw){
  const theme=agendaThemePartsV424(agendaPrintValue(raw));
  return `<div class="stc-theme${theme.hasSubtitle?' stc-theme-with-subtitle-v459':''}"><span class="stc-theme-title-v459">${esc(theme.title||'Meeting Agenda')}</span>${theme.hasSubtitle?`<span class="stc-theme-subtitle-v459">${esc(theme.subtitle)}</span>`:''}</div>`;
}

/* ===== function agendaStcA4HTML ===== */
function agendaStcA4HTML(record){
  const club=(db.clubs||[]).find(c=>normalized(c.number)===normalized(record.clubNumber));
  const profile=club?publicClubProfile(club):{};
  const ex=record.exco||{},date=agendaStcDate(record),word=record.wordOfDay||{};
  const term=agendaTermLabel(record);
  const officialLogo=agendaToastmastersLogoUrl();
  const area=String(record.area||club?.area||'').trim();
  const addr=[record.venue||profile.locationTitle||profile.publicLocation,profile.locationAddress].map(v=>agendaPrintValue(v)).filter(Boolean);
  const location=agendaVenueLinesV417(record,addr.join(' · '));
  const zone=agendaPrintValue(record.timezone)||clubTimezoneInfo(club||{},profile).alias||'';
  const mode=String(profile.meetingMode||club?.mode||'').trim();
  const meetingType=agendaPrintZoneFreeV417(mode)||'Club Meeting';
  const contact=agendaPrintValue(profile.posterContactValue||profile.primaryContact||'');
  const social=agendaPrintValue(profile.instagram||'');
  const clubSchedule=agendaPrintZoneFreeV417(agendaPrintValue(profile.meetingSchedule||''));
  const exco=[
    ['President',ex.president],['VP of Education',ex.vpEducation],
    ['VP of Membership',ex.vpMembership],['VP of Public Relations',ex.vpPr],
    ['Secretary',ex.secretary],['Treasurer',ex.treasurer],
    ['Sergeant at Arms',ex.saa],['Immediate Past President',ex.immediatePastPresident]
  ].filter(([,name])=>agendaPrintValue(name));
  const count=agendaTemplateSpeakers(record,agendaTemplateConfig(record).speakerSlots).length;
  const long=exco.length>=8&&count>=5;
  const pageClass=long?'stc-busy':count>=5?'stc-five':'';
  return `<article class="agenda-a4-page stc-agenda-page ${pageClass}" data-a4-template="stc">
    <div class="stc-sheet">
      <header class="stc-masthead">
        <div class="stc-logo"><img src="${officialLogo}" onerror="if(!this.dataset.officialGlobeSvgFallback){this.dataset.officialGlobeSvgFallback='1';this.src=window.AGENDA_OFFICIAL_GLOBE_SVG_V372;}" alt="Official Toastmasters globe logo"></div>
        <div class="stc-masthead-center"><strong>${esc(record.clubName||'Toastmasters Club')}</strong>
          <span>Club #${esc(agendaClubNumberDisplay(record.clubNumber))} · ${esc(area?`Area ${area} · `:'')}Division G · District 87</span>
          ${clubSchedule?`<small>${esc(clubSchedule)}</small>`:''}
        </div>
        <div class="stc-masthead-brand"><strong>${esc((record.clubName||'Toastmasters Club').replace(/\s*Toastmasters\s*Club$/i,'').trim()||'Toastmasters')}</strong><span>TOASTMASTERS CLUB</span></div>
      </header>
      <div class="stc-content">
        <aside class="stc-sidebar">
          <div class="stc-date-panel"><span>${esc(date.weekday)},</span><strong>${esc(date.day)} <small>${esc(date.monthYear)}</small></strong><em class="stc-time-only-v417">${esc(agendaStcDisplayTime(record.startTime))}</em></div>
          <div class="stc-meeting-badge">${esc(meetingType.toUpperCase())}</div>
          <div class="stc-side-venue"><strong>ON-SITE LOCATION / PLATFORM</strong>${location.length?location.map(v=>`<span>${esc(v)}</span>`).join(''):'<span>Venue to be confirmed</span>'}${contact?`<small>${esc(contact)}</small>`:''}</div>
          ${agendaSupportSidebarV407(record)}
          <div class="stc-exco-head"><strong>EXECUTIVE COMMITTEE</strong><span>${esc(term)}</span></div>
          <div class="stc-exco-list">${exco.map(([role,name])=>`<div class="stc-exco-person"><span>${esc(role)}</span><strong>${esc(agendaFormalCredentialName(name,record.clubNumber))}</strong></div>`).join('')}</div>
        </aside>
        <main class="stc-main">
          ${agendaStcThemeHTMLV459(record.theme)}
          <div class="stc-word-panel">
            <strong>WORD OF<br>THE DAY</strong>
            <div>${agendaPrintValue(word.word)?`<b>${esc(agendaPrintValue(word.word))}</b>`:''}${agendaPrintValue(word.pronunciation)?` <span>${esc(agendaPrintValue(word.pronunciation))}</span>`:''}${agendaPrintValue(word.definition)?`<p>${esc(agendaPrintValue(word.definition))}</p>`:''}${!agendaPrintValue(word.word)?'<p>Word of the Day not supplied.</p>':''}</div>
          </div>
          <div class="stc-table-head"><b>TIME</b><b>ACTIVITY</b><b>TOASTMASTER IN CHARGE</b></div>
          <div class="stc-timeline">${agendaStcBody(record)}</div>
        </main>
      </div>
      <footer class="stc-footer"><strong>FOLLOW US ON SOCIAL MEDIA</strong><span>${esc(social||record.clubName||'')}</span></footer>
    </div>
  </article>`;
}

/* ===== function agendaV370Officers ===== */
function agendaV370Officers(record){
  const ex=record?.exco||{};
  const fields=[
    ['President',ex.president],['VP Education',ex.vpEducation],['VP Membership',ex.vpMembership],
    ['VP Public Relations',ex.vpPr],['Secretary',ex.secretary],['Treasurer',ex.treasurer],
    ['Sergeant at Arms',ex.saa],['Immediate Past President',ex.immediatePastPresident]
  ];
  return fields.map(([role,value])=>[role,agendaPrintValue(value)?agendaFormalCredentialName(value,record.clubNumber):'']).filter(([,name])=>name);
}

/* ===== function agendaV370Club ===== */
function agendaV370Club(record){
  return (db.clubs||[]).find(c=>normalized(c.number)===normalized(record.clubNumber))||null;
}

/* ===== function agendaDivisionV646 ===== */
function agendaDivisionV646(meta){const a=String(meta&&meta.area||'').trim();return /^[A-Z]/.test(a)?a[0]:'';}

/* ===== function agendaDistrictLineV646 ===== */
function agendaDistrictLineV646(meta){const d=agendaDivisionV646(meta);return d?`District 87 · Division ${d}`:'District 87';}

/* ===== function agendaV370Meta ===== */
function agendaV370Meta(record){
  const club=agendaV370Club(record);
  const profile=club?publicClubProfile(club):{};
  const area=record.area||club?.area||'';
  const timezone=agendaPrintValue(record.timezone)||(club?clubTimezoneInfo(club,profile).alias:'')||'';
  const lines=[agendaPrintValue(record.venue)||agendaPrintValue(profile.publicLocation)||agendaPrintValue(profile.locationTitle),agendaPrintValue(profile.locationAddress)].filter(Boolean);
  const location=agendaVenueLinesV417(record,[...new Map(lines.map(l=>[normalized(l),l])).values()].join(' · ')).join(' · ');
  return {club,profile,area,timezone,location,logo:agendaToastmastersLogoUrl(),date:agendaPrettyDateLong(record.meetingDate||''),social:agendaPrintValue(profile.instagram||''),schedule:agendaPrintValue(profile.meetingSchedule||''),term:agendaTermLabel(record)};
}

/* ===== function agendaV370OfficerHTML ===== */
function agendaV370OfficerHTML(record,kind){
  return agendaV370Officers(record).map(([role,name])=>`<div class="${kind}-officer"><b>${esc(role)}</b><span>${esc(name)}</span></div>`).join('');
}

/* ===== function agendaV370Row ===== */
function agendaV370Row(t,duration,title,person='',kind=''){
  return `<div class="v370-program-row ${kind?'v370-'+kind:''}">
    <span class="v370-time">${esc(t||'')}</span><span class="v370-duration">${esc(duration||'')}</span>
    <div class="v370-program">${title}</div><div class="v370-person">${esc(person||'')}</div>
  </div>`;
}

/* ===== function agendaV370Section ===== */
function agendaV370Section(title,right='Person in charge',startClock=''){
  // The colored section markers show the actual scheduled session start, not an added duration.
  const clock=startClock?` data-section-start="${esc(startClock)}"`:'';
  return `<div class="v370-program-section"${clock}><span></span><span></span><b>${esc(title)}</b><b>${esc(right)}</b></div>`;
}

/* ===== function agendaV370Programme ===== */
function agendaV370Programme(record,flavor='btcClassic'){
  const r=agendaMeetingRenderRoles(record),cfg=agendaTemplateConfig(record),speakers=agendaTemplateSpeakers(record,cfg.speakerSlots);
  const name=v=>agendaStcPerson(v,record);let cur=agendaStartMinutes(record),out='';
  const at=()=>agendaStcAt(cur);
  const add=(title,person='',mins=0,kind='',duration='')=>{out+=agendaV370Row(at(),duration||(mins?String(mins):''),`<strong>${esc(title)}</strong>`,person,kind);cur+=mins;};
  const sub=(title,person='',duration='')=>{out+=agendaV370Row('',duration,esc(title),person,'sub');};
  const section=(title,right)=>out+=agendaV370Section(title,right,['mbtc2026','mbtc2025'].includes(flavor)?at():'');
  section('MEETING OPENING');add('Call Meeting to Order',name(r.saa),2);
  if(name(r.president))add(`${record.roles?.actingPresident?'Acting President':'Club President'} · Opening Remarks`,name(r.president),4);
  add('Toastmaster of the Meeting · Opening Remarks',name(r.tom),5);
  sub('Welcome guests · Introduce theme and meeting programme');
  add('General Evaluator · Introduce Evaluation Team',name(r.ge),5);
  [['Timer',r.timer],['Ah-Counter',r.ahCounter],['Grammarian',r.grammarian],['Ballot Counter',r.ballotCounter]].forEach(([role,v])=>{if(name(v))sub(role,name(v));});
  if(cfg.installation)add('Club Executive Committee Installation',name(r.president),10);
  if(cfg.education&&record.education){section('EDUCATIONAL SESSION','Speaker');add(record.education.title||'Educational Session',name(record.education.speaker),Math.max(10,agendaUpperTimeMinutes(record.education.time,15)),'focus');}
  const prepared=()=>{section(cfg.marathon?'SPEECH MARATHON':'PREPARED SPEECH','Speaker');
    if(!speakers.length){add('Prepared Speech Session','',15);return;}
    speakers.forEach((sp,i)=>{
      const speaker=name(sp.name),title=agendaPrintValue(sp.title)||`Prepared Speech ${i+1}`;
      const details=[agendaPrintValue(pathwayDisplayName(sp.pathway)),agendaPrintValue(sp.projectNum),agendaPrintValue(sp.projectName)].filter(Boolean).join(' · ');
      const duration=agendaUpperTimeMinutes(sp.time,7)+2;
      out+=agendaV370Row(at(),`${agendaTimeRangeDisplayV415(agendaPrintValue(sp.time)||'5–7')}`, `<strong>${i+1}. ${esc(title)}</strong>${details?`<small>${esc(details)}</small>`:''}`,speaker,'speech');
      cur+=duration;
    });if(name(r.timer)){sub('Timer’s Report · Prepared Speeches',name(r.timer));cur+=agendaTimerReportMinutes(record);}
  };
  const evals=(insideGe=false)=>{
    if(!insideGe)section('SPEECH EVALUATION','Evaluator');
    speakers.forEach((sp,i)=>{out+=agendaV370Row(at(),'2–3',`<strong>Speech Evaluator ${i+1}</strong><small>Evaluating ${esc(name(sp.name)||'Prepared Speech')}</small>`,name(sp.evaluator),'evaluation');cur+=AGENDA_EVALUATION_SLOT_MINUTES;});cur=Math.ceil(cur);
    if(name(r.timer)){sub('Timer’s Report · Speech Evaluations',name(r.timer));cur+=agendaTimerReportMinutes(record);}
  };
  const br=()=>add(`BREAK · ${agendaBreakMinutes(record)} mins`,name(r.saa),agendaBreakMinutes(record),'break');
  const topics=()=>{if(cfg.marathon)return;section('TABLE TOPICS','Table Topics Master');const n=agendaPlannedTopicsCount(record);add(`Table Topics Session · ${n} planned speakers`,name(r.ttm),agendaTableTopicsMinutes(record),'focus',`${agendaTableTopicsMinutes(record)}`);if(name(r.timer)){sub('Timer’s Report · Table Topics',name(r.timer));cur+=agendaTimerReportMinutes(record);}};
  const geReports=()=>{
    if(agendaHasTteV407(record)){
      out+=agendaV370Row(at(),'','Table Topics Evaluator’s Report',name(r.tableTopicsEvaluator),'sub ge-report-v419');cur+=5;
    }
    if(agendaGeRoleReportMinutes(record,'grammarian')){
      out+=agendaV370Row(at(),'4','Grammarian Report',name(r.grammarian),'sub ge-report-v419');
      cur+=AGENDA_GRAMMARIAN_REPORT_MINUTES;
    }
    if(agendaGeRoleReportMinutes(record,'ahCounter')){
      out+=agendaV370Row(at(),'2','Ah-Counter Report',name(r.ahCounter),'sub ge-report-v419');
      cur+=AGENDA_AH_COUNTER_REPORT_MINUTES;
    }
    if(name(r.timer)){sub('Timer’s Report · GE Team',name(r.timer));cur+=agendaTimerReportMinutes(record);}
    cur+=AGENDA_GE_TEAM_BUFFER_MINUTES; // counted GE team transition
    add('General Evaluator’s Report',name(r.ge),AGENDA_GE_REPORT_MINUTES);
  };
  agendaMeetingFlowStages(record).forEach(stage=>{if(stage==='prepared')prepared();else if(stage==='speechEval')evals();else if(stage==='break'&&!cfg.marathon)br();else if(stage==='topics')topics();else if(stage==='ge'){section(['mbtc2025','mbtc2026'].includes(flavor)?'GENERAL EVALUATION SESSION':'GE TEAM REPORTS','GE Team');geReports();}});
  section('FINAL SESSION');add('Hall of Fame · Awards and Voting',name(r.ballotCounter),5);add('Announcements · Guest Comments · Closing Remarks',name(r.president),5);
  out+=agendaV370Row(at(),'','<strong>Meeting Adjourned</strong>',name(r.president),'adjourn');return out;
}

/* ===== function agendaV370Word ===== */
function agendaV370Word(record){
  const w=record.wordOfDay||{},word=agendaPrintValue(w.word),pron=agendaPrintValue(w.pronunciation),def=agendaPrintValue(w.definition);
  return `<div class="v370-word"><strong>WORD OF THE DAY</strong><span>${word?`<b>${esc(word)}</b>`:''}${pron?` <em>${esc(pron)}</em>`:''}${def?`<small>${esc(def)}</small>`:''}</span></div>`;
}

/* ===== function agendaBintuluA4HTML ===== */
function agendaBintuluA4HTML(record){
  const meta=agendaV370Meta(record),roles=agendaMeetingRenderRoles(record);
  const officers=agendaV370OfficerHTML(record,'bintulu');
  const next=agendaPrintValue(record.nextMeetingDate)?agendaPrettyDateLong(record.nextMeetingDate):'';
  const r=roles;
  const name=v=>agendaStcPerson(v,record);
  let timeline=agendaStcBody(record);
  // The original Bintulu document emphasizes an unboxed, quietly ruled programme.
  return `<article class="agenda-a4-page bintulu-agenda-page" data-a4-template="bintulu">
    <div class="bintulu-sheet">
      <header class="bintulu-header"><div class="bintulu-brand"><img src="${meta.logo}" onerror="if(!this.dataset.officialGlobeSvgFallback){this.dataset.officialGlobeSvgFallback='1';this.src=window.AGENDA_OFFICIAL_GLOBE_SVG_V372;}" alt="Official Toastmasters globe logo"></div>
        <div class="bintulu-title"><strong>${esc(record.clubName||'Toastmasters Club')}</strong><span>Club #${esc(agendaClubNumberDisplay(record.clubNumber))} · ${esc(meta.area?`Area ${meta.area} · `:'')}${esc(agendaDivisionV646(meta)?`Division ${agendaDivisionV646(meta)} · `:'')}District 87</span></div>
      </header>
      <div class="bintulu-intro"><strong class="bintulu-theme-copy-v462"><span class="bintulu-theme-label-v462">MEETING THEME</span>${agendaThemeCopyV462(record.theme)}</strong><span>${esc(meta.date)} · ${esc(agendaStcDisplayTime(record.startTime))}</span></div>
      ${agendaPrintValue(record.wordOfDay?.word)?`<div class="bintulu-word">${agendaV370Word(record)}</div>`:''}
      <div class="bintulu-columns"><aside class="bintulu-sidebar">
        <div class="bintulu-officers">${officers}</div>
        ${meta.schedule?`<p class="bintulu-info"><b>Our regular meetings</b>${esc(agendaPrintZoneFreeV417(meta.schedule))}</p>`:''}
        ${meta.location?`<p class="bintulu-info"><b>Venue / Platform</b>${agendaVenueLinesHTMLV417(record,meta.location)}</p>`:''}
        ${meta.social?`<p class="bintulu-info"><b>Connect with us</b>${esc(meta.social)}</p>`:''}
        ${next?`<p class="bintulu-info agenda-next-meeting-v417"><b>NEXT MEETING</b>${esc(next)}</p>`:''}
        ${agendaSupportSidebarV407(record)}
      </aside>
      <main class="bintulu-main">
        
        <div class="bintulu-table-head"><b>TIME</b><b>PROGRAMME</b><b>PERSON IN CHARGE</b></div>
        <div class="bintulu-lines">${timeline}</div>
      </main></div>
      <footer class="bintulu-footer">${esc(meta.social||'Toastmasters International · District 87')}</footer>
    </div>
  </article>`;
}

/* ===== function agendaClassicA4HTML ===== */
function agendaClassicA4HTML(record,flavor){
  const meta=agendaV370Meta(record),isUbud=flavor==='ubudClassic';
  const next=agendaPrintValue(record.nextMeetingDate)?agendaPrettyDateLong(record.nextMeetingDate):'';
  const w=record.wordOfDay||{};
  const officerHTML=agendaV370OfficerHTML(record,'classic');
  return `<article class="agenda-a4-page classic-agenda-page ${isUbud?'ubud-classic-agenda':'btc-classic-agenda'}" data-a4-template="${flavor}">
    <div class="classic-sheet">
      <header class="classic-header">
        <img src="${meta.logo}" onerror="if(!this.dataset.officialGlobeSvgFallback){this.dataset.officialGlobeSvgFallback='1';this.src=window.AGENDA_OFFICIAL_GLOBE_SVG_V372;}" alt="Official Toastmasters globe logo">
        <div><strong>${esc(record.clubName||'Toastmasters Club')}</strong><small>Club #${esc(agendaClubNumberDisplay(record.clubNumber))} · ${esc(meta.area?`Area ${meta.area} · `:'')}District 87</small></div>
        <span>MEETING AGENDA</span>
      </header>
      <div class="classic-intro"><div class="classic-theme-v462 classic-theme-v464"><span class="classic-theme-label-v462">MEETING THEME</span>${agendaThemeCopyV462(record.theme)}<time>${esc(meta.date)}</time></div>
      ${agendaPrintValue(w.word)?agendaV370Word(record):''}</div>
      <div class="classic-columns"><aside class="classic-sidebar">
        <div class="classic-sidebar-title">EXECUTIVE COMMITTEE<small>${esc(meta.term)}</small></div>
        <div class="classic-officers">${officerHTML}</div>
        ${meta.location?`<div class="classic-side-note"><b>MEETING VENUE / ONLINE</b>${agendaVenueLinesHTMLV417(record,meta.location)}</div>`:''}
        ${meta.schedule?`<div class="classic-side-note"><b>REGULAR MEETINGS</b>${esc(agendaPrintZoneFreeV417(meta.schedule))}</div>`:''}
        ${next?`<div class="classic-side-note agenda-next-meeting-v417"><b>NEXT MEETING</b>${esc(next)}</div>`:''}
        ${agendaSupportSidebarV407(record)}
      </aside><main class="classic-main">
        <div class="v370-program-header"><b>TIME</b><b>DUR.</b><b>PROGRAMME</b><b>PERSON IN CHARGE</b></div>
        <div class="classic-timeline">${agendaV370Programme(record,flavor)}</div>
      </main></div>
      <footer class="classic-footer"><b>${isUbud?'WHERE LEADERS ARE MADE':esc(agendaDistrictLineV646(meta).toUpperCase())}</b><span>${esc(meta.social||agendaDistrictLineV646(meta))}</span></footer>
    </div>
  </article>`;
}

/* ===== function agendaV372A4HTML ===== */
function agendaV372A4HTML(record,flavor){
  const meta=agendaV370Meta(record), isMakassar=flavor==='makassarGrid', isMbtc25=flavor==='mbtc2025',
        isMbtc26=flavor==='mbtc2026', isTnc=flavor==='baliTnc';
  const exco=agendaV370Officers(record), w=record.wordOfDay||{},
        theme=agendaPrintValue(record.theme)||'Regular Meeting',
        word=agendaPrintValue(w.word), pron=agendaPrintValue(w.pronunciation), definition=agendaPrintValue(w.definition),
        date=meta.date||'', zone=meta.timezone||'',
        clubName=agendaPrintValue(record.clubName)||'Toastmasters Club',
        clubNo=agendaClubNumberDisplay(record.clubNumber),
        format=agendaPrintZoneFreeV417(agendaPrintValue(meta.profile?.meetingMode||meta.club?.mode||'')),
        next=agendaPrintValue(record.nextMeetingDate)?agendaPrettyDateLong(record.nextMeetingDate):'',
        social=agendaPrintValue(meta.social),
        socialLine=social||'Toastmasters International',
        term=agendaTermLabel(record);
  const officerList=exco.map(([role,name],i)=>`<div class="v372-officer ${isMbtc25?(i%2?'alternate':''):''}"><b>${esc(role)}</b><strong>${esc(name)}</strong></div>`).join('');
  const themeParts=agendaThemePartsV424(theme);
  const mission='Integrity · Respect · Service · Excellence';
  const wordBlock=word?`<div class="v372-word"><b>WORD OF THE DAY</b><strong>${esc(word)}</strong>${pron?`<em>${esc(pron)}</em>`:''}${definition?`<p>${esc(definition)}</p>`:''}</div>`:'';
  const eventDetails=meta.location?`<div class="v372-venue"><b>VENUE / PLATFORM</b>${agendaVenueLinesHTMLV417(record,meta.location)}</div>`:'';
  const schedule=meta.schedule?`<div class="v372-sidebar-note"><b>REGULAR MEETINGS</b><span>${esc(agendaPrintZoneFreeV417(meta.schedule))}</span></div>`:'';
  const nextBlock=next?`<div class="v372-sidebar-note agenda-next-meeting-v417"><b>NEXT MEETING</b><span>${esc(next)}</span></div>`:'';
  const programme=agendaV370Programme(record,flavor);
  const topRight=isMbtc25||isMbtc26?`${esc(clubNo)} · District 87`:isMakassar?esc(agendaDistrictLineV646(meta)):`Club #${esc(clubNo)}`;
  const officerTitle='EXECUTIVE COMMITTEE';
  return `<article class="agenda-a4-page v372-agenda-page v372-${flavor}" data-a4-template="${flavor}" aria-label="${esc(flavor)} A4 meeting agenda">
    <div class="v372-sheet">
      <header class="v372-header">
        <div class="v372-brand"><img src="${meta.logo}" onerror="if(!this.dataset.officialGlobeSvgFallback){this.dataset.officialGlobeSvgFallback='1';this.src=window.AGENDA_OFFICIAL_GLOBE_SVG_V372;}" alt="Official Toastmasters globe logo"></div>
        <div class="v372-header-copy"><strong>${esc(clubName)}</strong><small>${topRight}${meta.area?` · Area ${esc(meta.area)}`:''}</small></div>
        ${isMakassar?`<div class="v372-header-spacer" aria-hidden="true"></div>`:''}
      </header>
      <div class="v372-heading">
        ${isMbtc25?`<div class="v372-day-tag">${esc(date)}${format?` · ${esc(format)}`:''}</div>`:''}
        ${!isMbtc25?`<small>${esc(date)}${format?` · ${esc(format)}`:''}</small>`:''}
        ${themeParts.hasSubtitle?`<strong>${esc(themeParts.title)}</strong><div class="v372-theme-subtitle-v424">${esc(themeParts.subtitle)}</div>`:`<strong>${esc(theme)}</strong>`}
        ${(isMakassar||isTnc)&&word?`<div class="v372-compact-word"><b>WORD OF THE DAY · ${esc(word)}</b>${pron?` <span>${esc(pron)}</span>`:''}${definition?`<small>${esc(definition)}</small>`:''}</div>`:''}
      </div>
      <div class="v372-content">
        <aside class="v372-sidebar">
          ${(isMbtc25||isMbtc26)?wordBlock:''}
          ${isTnc?`<div class="v372-format-banner">${esc(format||'CLUB MEETING')}</div>`:''}
          <div class="v372-info"><b>${isMakassar?'CLUB OFFICERS':'MEETING INFORMATION'}</b>
            ${isMakassar?'':`<div class="v418-meeting-date"><strong>${esc(date)}</strong></div>`}
            ${isMakassar?'':eventDetails}
          </div>
          <div class="v372-exco-label"><strong>${officerTitle}</strong><small>${esc(term)}</small></div>
          <div class="v372-officer-list">${officerList}</div>
          ${isMakassar?eventDetails:''}
          ${schedule}${nextBlock}
          ${agendaSupportSidebarV407(record)}
          ${isTnc&&agendaPrintValue(meta.profile?.mission)?`<div class="v372-sidebar-note"><b>CLUB MISSION</b><span>${esc(agendaPrintValue(meta.profile.mission))}</span></div>`:''}
          ${isMakassar?`<div class="v372-sidebar-note v372-core-values"><b>TOASTMASTERS CORE VALUES</b><span>${esc(mission)}</span></div>`:''}
          ${social?`<div class="v372-sidebar-note"><b>FOLLOW US</b><span>${esc(social)}</span></div>`:''}
        </aside>
        <main class="v372-main">
          <div class="v372-timeline-head"><b>TIME</b><b>MIN.</b><b>PROGRAMME</b><b>PERSON IN CHARGE</b></div>
          <div class="v372-timeline">${programme}</div>
        </main>
      </div>
      <footer class="v372-footer"><strong>${isMakassar?'WHERE LEADERS ARE MADE':isMbtc25?mission:esc(agendaDistrictLineV646(meta).toUpperCase())}</strong><span>${esc(socialLine)}${meta.area?` · Area ${esc(meta.area)}`:''}</span></footer>
    </div>
  </article>`;
}

/* ===== function agendaShortPersonV609 ===== */
function agendaShortPersonV609(display){
  const m=String(display||'').trim().match(/^(?:(DTM|TM)\s+)?(.*?)(?:\s*(\([^()]*\)))?$/);
  if(!m||!m[2])return String(display||'').trim();
  const tokens=m[2].split(/\s+/).filter(Boolean),skip=/^(?:i|ni|ir|dr)$/i;
  let name=tokens.join(' ');
  if(tokens.length>1)name=tokens.find(t=>!skip.test(t))||tokens[0];
  return [m[1],name,m[3]].filter(Boolean).join(' ');
}

/* ===== function agendaMbtc2026Programme ===== */
function agendaMbtc2026Programme(record){
  const r=agendaMeetingRenderRoles(record),cfg=agendaTemplateConfig(record),speakers=agendaTemplateSpeakers(record,cfg.speakerSlots);
  const name=v=>agendaShortPersonV609(agendaStcPerson(v,record));
  let cur=agendaStartMinutes(record),out='',weight=0,first=true;
  const at=()=>agendaStcAt(cur);
  const bar=(title,right='Toastmasters In-Charge')=>{out+=`${first?'':'</div>'}<div class="m26-sec"><div class="m26-bar${first?' is-first':''}"><div class="m26-clock">${esc(at())}</div><div class="m26-bar-title">${esc(title)}</div><div class="m26-bar-right">${esc(right)}</div></div>`;first=false;weight+=1.9;};
  const row=(mins,html,person='',kind='')=>{out+=`<div class="m26-row${kind?' m26-'+kind:''}${person?'':' m26-wide'}"><div class="m26-min">${mins?esc(String(mins))+"'":''}</div><div class="m26-act">${html}</div><div class="m26-who">${esc(person||'')}</div></div>`;weight+=1;};
  const timerReport=(silent=false)=>{if(!name(r.timer))return;const m=agendaTimerReportMinutes(record);if(!silent)row('',"<b>Timer’s Report</b>",name(r.timer));cur+=m;};
  bar('Meeting Intro');
  row(2,'<b>Call Meeting to Order by Sergeant at Arms (SAA)</b>',name(r.saa));cur+=2;
  if(name(r.president)){row(4,`<b>Welcome by ${record.roles?.actingPresident?'Acting Club President':'Club President'}</b>`,name(r.president));cur+=4;}
  row('','President introduces Toastmaster of the Meeting','','intro');
  bar('Opening Session');
  row(5,'<b>TOM explains Meeting Structure, Theme &amp; WOD, and welcomes guests</b>',name(r.tom));cur+=5;
  row(5,'<b>General Evaluator (GE), explains all roles</b>',name(r.ge));cur+=5;
  [['Grammarian',r.grammarian],['Ah Counter',r.ahCounter],['Timer',r.timer],['Ballot Counter',r.ballotCounter]].forEach(([role,v])=>{if(name(v))row('',`<b>• ${role}</b>`,name(v));});
  if(cfg.installation){row(10,'<b>Club Executive Committee Installation</b>',name(r.president));cur+=10;}
  if(cfg.education&&record.education){bar('Education Session','Speaker');const m=Math.max(10,agendaUpperTimeMinutes(record.education.time,15));row(m,`<b>${esc(record.education.title||'Educational Session')}</b>`,name(record.education.speaker));cur+=m;}
  const prepared=()=>{
    bar(cfg.marathon?'Speech Marathon':'Prepared Speech Session','Speakers');
    if(!speakers.length){row(15,'<b>Prepared Speech Session</b>','');cur+=15;return;}
    let total=0;
    const items=speakers.map((sp,i)=>{total+=agendaUpperTimeMinutes(sp.time,7)+2;
      return {time:agendaPrintValue(sp.time)?agendaTimeRangeDisplayV415(agendaPrintValue(sp.time)):'',title:agendaPrintValue(sp.title)||`Prepared Speech ${i+1}`,pathway:agendaPrintValue(pathwayDisplayName(sp.pathway)),code:agendaPrintValue(sp.projectNum),project:agendaPrintValue(sp.projectName),person:name(sp.name)};});
    row(2,'TOM introduces Speakers and Speeches',name(r.tom),'intro');cur+=2;
    const blockMin=Math.max(1,total-2);
    out+=`<div class="m26-speech"><div class="m26-min" style="grid-row:1 / span ${items.length}">${esc(String(blockMin))}'</div>${items.map((it,i)=>`<div class="m26-act m26-sp-act" style="grid-row:${i+1}"><span class="m26-sp-head"><i class="m26-sp-title">${esc(it.title)}</i>${it.time?`<span class="m26-sp-time">${esc(it.time)}</span>`:''}</span><span class="m26-sp-meta"><span>${esc(it.pathway)}</span><span>${esc(it.code)}</span><span>${esc(it.project)}</span></span></div><div class="m26-who" style="grid-row:${i+1}">${esc(it.person)}</div>`).join('')}</div>`;
    weight+=items.length*2.2;cur+=blockMin;timerReport();
  };
  const evals=()=>{
    bar('Evaluation Session');
    if(speakers.length)row('','GE calls upon Speech Evaluators',name(r.ge),'intro');
    if(speakers.length){
      const total=Math.ceil(AGENDA_EVALUATION_SLOT_MINUTES*speakers.length);
      out+=`<div class="m26-speech m26-evalblock"><div class="m26-min" style="grid-row:1 / span ${speakers.length}">${total}'</div>${speakers.map((sp,i)=>`<div class="m26-act m26-eval-act" style="grid-row:${i+1}">Speech Evaluation for ${esc(name(sp.name)||'Prepared Speech')}</div><div class="m26-who" style="grid-row:${i+1}">${esc(name(sp.evaluator))}</div>`).join('')}</div>`;
      weight+=speakers.length;cur+=AGENDA_EVALUATION_SLOT_MINUTES*speakers.length;
    }
    cur=Math.ceil(cur);timerReport();
  };
  const br=()=>{bar('Break + Group Photo','SAA');const m=agendaBreakMinutes(record);row(m,'<b>Short break followed by a group photo led by the SAA.</b>','');cur+=m;};
  const topics=()=>{
    if(cfg.marathon)return;
    bar('Table Topic Session');
    const total=Math.max(3,agendaTableTopicsMinutes(record));
    row(2,'Table Topics Introduction',name(r.ttm),'intro');cur+=2;
    row(total-2,'<b>Table Topics Speakers &amp; Eval (2-4 min each)</b>','Audiences');cur+=total-2;
    timerReport();
  };
  const geReports=(merged)=>{
    if(!merged)bar('General Evaluation Session');
    if(agendaHasTteV407(record)){row(5,'<b>Table Topics Evaluator’s Report</b>',name(r.tableTopicsEvaluator));cur+=5;}
    if(agendaGeRoleReportMinutes(record,'grammarian')){row(AGENDA_GRAMMARIAN_REPORT_MINUTES,'<b>Grammarian’s Report</b>',name(r.grammarian));cur+=AGENDA_GRAMMARIAN_REPORT_MINUTES;}
    if(agendaGeRoleReportMinutes(record,'ahCounter')){row(AGENDA_AH_COUNTER_REPORT_MINUTES,'<b>Ah Counter’s Report</b>',name(r.ahCounter));cur+=AGENDA_AH_COUNTER_REPORT_MINUTES;}
    timerReport(merged); // one timer's report already covers the evaluation session
    cur+=AGENDA_GE_TEAM_BUFFER_MINUTES;
    row(AGENDA_GE_REPORT_MINUTES,'<b>GE’s Report</b>',name(r.ge));cur+=AGENDA_GE_REPORT_MINUTES;
    row(5,'<b>Ballot Counter announces Best Speakers</b>',name(r.ballotCounter));cur+=5;
  };
  let previous='';
  agendaMeetingFlowStages(record).forEach(stage=>{
    if(stage==='prepared')prepared();
    else if(stage==='speechEval')evals();
    else if(stage==='break'&&!cfg.marathon)br();
    else if(stage==='topics')topics();
    else if(stage==='ge')geReports(previous==='speechEval');
    previous=stage;
  });
  bar('Final Session');
  row(10,'<b>TOM calls Club President to close meeting</b>',name(r.president));cur+=10;
  row('','Guest Comments, Announcements, and Closing Remarks','','intro');
  bar('Meeting Adjourned','');
  return {html:out+'</div>',weight};
}

/* ===== function agendaMbtc2026A4HTML ===== */
function agendaMbtc2026A4HTML(record){
  const meta=agendaV370Meta(record),club=meta.club,prog=agendaMbtc2026Programme(record);
  const w=record.wordOfDay||{},word=agendaPrintValue(w.word),pron=agendaPrintValue(w.pronunciation);
  let meaning=agendaPrintValue(w.definition),example=agendaPrintValue(w.example);
  const ex=meaning.match(/\n\s*\n?\s*Example\s*:\s*([\s\S]*)$/i);
  if(ex){if(!example)example=ex[1].trim();meaning=meaning.slice(0,ex.index).trim();}
  const clubName=agendaPrintValue(record.clubName)||'Toastmasters Club';
  const title=/toastmasters/i.test(clubName)||normalized(record.clubNumber)!=='01505268'?clubName:`${clubName} Toastmasters Club`;
  const date=meta.date||'';
  const contact=n=>{try{return (window.agendaExcoContactsV524&&window.agendaExcoContactsV524(record.clubNumber,n)||{}).wa||'';}catch(_){return '';}};
  const labels={'President':'Club President'};
  const cards=agendaV370Officers(record).map(([role,n])=>{const phone=contact(n);return `<div class="m26-card"><span>${esc(labels[role]||role)}</span><b>${esc(n)}</b>${phone?`<em>${esc(phone)}</em>`:''}</div>`;}).join('');
  const support=agendaSupportListV407(record).map(([role,v])=>[role==='Befriend Guests'?'Befriend Guest':role,agendaShortPersonV609(agendaStcPerson(v,record)).replace(/^(?:DTM|TM)\s+/,'')]);
  const supportCard=support.length?`<div class="m26-card m26-support"><span class="m26-support-title">Meeting Support</span>${support.map(([role,n])=>`<span>${esc(role)}</span><b>${esc(n)}</b>`).join('')}</div>`:'';
  const venue=agendaVenueLinesV417(record).slice(0,2).filter(Boolean);
  const next=agendaPrintValue(record.nextMeetingDate)?agendaPrettyDateLong(record.nextMeetingDate):'';
  const profile=meta.profile||{};
  const handle=v=>String(v||'').replace(/^https?:\/\/(www\.)?[^/]+\//i,'').replace(/^@/,'').replace(/\/$/,'').trim();
  const icons={
    instagram:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="6" fill="#d6249f"/><circle cx="12" cy="12" r="4.6" fill="none" stroke="#fff" stroke-width="2"/><circle cx="17.6" cy="6.4" r="1.3" fill="#fff"/></svg>',
    facebook:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#1877f2"/><path d="M13.2 20v-6.4h2.2l.4-2.6h-2.6V9.4c0-.8.3-1.3 1.4-1.3h1.3V5.8c-.2 0-1-.1-1.9-.1-2 0-3.3 1.2-3.3 3.4V11H8.5v2.6h2.2V20z" fill="#fff"/></svg>',
    youtube:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="4" fill="#e11d1d"/><path d="M10 9l5 3-5 3z" fill="#fff"/></svg>',
    tiktok:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" fill="#111"/><path d="M13 6v8.2a2.4 2.4 0 1 1-2-2.4M13 6c.3 1.8 1.4 2.9 3.2 3" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>'
  };
  const social=[['instagram',profile.instagram],['facebook',profile.facebook],['youtube',profile.youtube],['tiktok',profile.tiktok]].filter(([,v])=>handle(v)).map(([k,v])=>`<div class="m26-social-line">${icons[k]}<span>${esc(handle(v))}</span></div>`).join('');
  const area=meta.area?`Area ${meta.area}`:'';
  const division=agendaDivisionV646(meta)||(db.settings&&db.settings.divisionCode)||'';
  const rowsWeight=prog.weight;
  const rowH=Math.max(3.1,Math.min(5.0,5.0-(rowsWeight-38)*0.05)).toFixed(2),fs=Math.max(6.2,Math.min(7.6,7.6-(rowsWeight-38)*0.03)).toFixed(2),gap=Math.max(1.8,Math.min(3.4,3.4-(rowsWeight-38)*0.06)).toFixed(2);
  return `<article class="agenda-a4-page m26-page v372-mbtc2026" data-a4-template="mbtc2026" style="--m26-r:${rowH}mm;--m26-fs:${fs}pt;--m26-gap:${gap}mm" aria-label="A4 meeting agenda">
    <div class="m26-sheet">
      <div class="m26-logo"><img src="${meta.logo}" onerror="if(!this.dataset.officialGlobeSvgFallback){this.dataset.officialGlobeSvgFallback='1';this.src=window.AGENDA_OFFICIAL_GLOBE_SVG_V372;}" alt="Official Toastmasters globe logo"></div>
      <div class="m26-title">${esc(title)}</div>
      <div class="m26-wodh">Word of The Day</div>
      <div class="m26-theme"><span class="m26-theme-label">Theme:</span><div class="m26-theme-box">${agendaThemeCopyV462(record.theme)}</div><time class="m26-date">${esc(date)}</time></div>
      <aside class="m26-side">
        ${word||meaning?`<div class="m26-wod">
          ${word?`<div class="m26-word">${esc(word)}</div>`:''}
          ${pron?`<div class="m26-pron">${esc(pron)}</div>`:''}
          ${meaning?`<div class="m26-lab">Meaning:</div><div class="m26-meaning">${esc(meaning)}</div>`:''}
          ${example?`<div class="m26-lab">Example:</div><div class="m26-example">${esc(example)}</div>`:''}
        </div>`:'<div class="m26-wod"><div class="m26-pron">Word of the Day not supplied.</div></div>'}
        <div class="m26-exco-head">Executive Committee<br>${esc(agendaTermLabel(record).replace(/\s*[-–]\s*/,' - '))}</div>
        <div class="m26-cards">${cards}</div>
        ${venue.length?`<div class="m26-card m26-venue"><span>Meeting Venue</span><b>${esc(venue[0])}</b>${venue[1]?`<em>${esc(venue[1])}</em>`:''}</div>`:''}
        ${next?`<div class="m26-card m26-next"><span>Next Meeting</span><b>${esc(next)}</b></div>`:''}
        ${supportCard}
        ${social?`<div class="m26-social-head">Find Us at Social Media</div><div class="m26-social">${social}</div>`:''}
      </aside>
      <main class="m26-main">${prog.html}</main>
      <footer class="m26-foot"><div class="m26-foot-a">District 87${division?` Division ${esc(division)}`:''}${area?` ${esc(area)}`:''}</div><div class="m26-foot-b">Toastmasters Core Values:<br>RISE (Respect, Integrity, Service, Excellence)</div></footer>
    </div>
  </article>`;
}

/* ===== function agendaStcFlippedA4HTML ===== */
function agendaStcFlippedA4HTML(record){
  return agendaStcA4HTML(record)
    .replace('data-a4-template="stc"','data-a4-template="stcFlipped"')
    .replace('class="agenda-a4-page stc-agenda-page ','class="agenda-a4-page stc-agenda-page stc-flipped ');
}

/* ===== function agendaA4HTML ===== */
function agendaA4HTML(record){
  const design=agendaVisualStyle(record);
  const html=design==='mbtc2026'?agendaMbtc2026A4HTML(record):['mbtc2025','baliTnc','makassarGrid'].includes(design)?agendaV372A4HTML(record,design):design==='stc'?agendaStcA4HTML(record):design==='stcFlipped'?agendaStcFlippedA4HTML(record):design==='bsc'?agendaBscA4HTML(record):design==='bintulu'?agendaBintuluA4HTML(record):design==='btcClassic'?agendaClassicA4HTML(record,'btcClassic'):design==='ubudClassic'?agendaClassicA4HTML(record,'ubudClassic'):agendaBtcA4HTML(record);
  return html.replace(/(\b\d{1,2}[:.]\d{2})\s*PM\b/gi,'$1');
}

/* ===== function generateCommunityAgenda ===== */
function generateCommunityAgenda(){
  let record=communityAgendaCurrentRecord();
  const status=$('agendaGenerateStatus');
  if(!record){
    if(status){status.className='agenda-generate-status warning';status.textContent='No meeting record yet. Import or create a meeting first.';}
    return;
  }

  // The workspace form remains the source of the user's latest edits even when a section is collapsed.
  const editor=$('agendaRecordEditorDisclosure');
  if(editor && !editor.hidden){
    saveAgendaRecordEditor();
    record=communityAgendaCurrentRecord();
  }
  if(!record)return;

  record.warnings=agendaValidateMeeting(record);
  saveData();
  generatedMeetingsV725.add(record.id);
  renderCommunityAgendaRecord();

  const warnings=record.warnings?.length||0;
  const refreshedStatus=$('agendaGenerateStatus');
  if(refreshedStatus){
    refreshedStatus.className=`agenda-generate-status ${warnings?'warning':'success'}`;
    refreshedStatus.textContent=warnings
      ? `Agenda generated with ${warnings} critical item${warnings===1?'':'s'} still marked above. Review those items before downloading the PDF.`
      : 'Agenda ready. Download the A4 PDF beside the preview.';
  }
  const card=document.querySelector('.agenda-generated-card');
  card?.scrollIntoView({behavior:'smooth',block:'start'});
}

/* ===== function agendaStandalonePrintHtmlV375 ===== */
function agendaStandalonePrintHtmlV375(page){
  // v377: full-width A4 print with a 1-mm outer safe box. We reserve five
  // physical millimetres inside the page for printer tolerance and scale the
  // entire agenda together, so no programme row or masthead is clipped.
  // @page margin:0 may also suppress Safari's automatic date/URL text, but
  // the user's 'Print headers and footers' setting remains browser-controlled.
  const clean=page.cloneNode(true);
  clean.removeAttribute('tabindex');
  clean.querySelectorAll('[contenteditable]').forEach(el=>el.removeAttribute('contenteditable'));

  // Official transparent globe PNG. The vector is only a genuine fallback.
  const png=window.AGENDA_OFFICIAL_GLOBE_PNG_V373||AGENDA_OFFICIAL_GLOBE_PNG_V373;
  const svg=window.AGENDA_OFFICIAL_GLOBE_SVG_V372||AGENDA_OFFICIAL_GLOBE_SVG_V372;
  clean.querySelectorAll('img[alt*="Toastmasters"]').forEach(img=>{
    img.src=png;
    img.removeAttribute('onerror');
    img.onerror=function(){this.onerror=null;this.src=svg;};
    img.decoding='sync';
    img.loading='eager';
  });

  // Safari's "Print backgrounds" checkbox can remove dark header background
  // while keeping white type, making both club title and logo *seem* missing.
  // Make the masthead's pigment an actual printable SVG (not a CSS background).
  // This preserves the original colour and remains visible when that box is off.
  const mastheads=[
    ['.stc-masthead', clean.querySelector('.stc-flipped .stc-masthead')?'#0b4f71':'#8f1f3b'],
    ['.m26-title','#333333'],
    ['.v372-header', clean.classList.contains('v372-mbtc2026')?'#353535':clean.classList.contains('v372-mbtc2025')?'#044b6f':clean.classList.contains('v372-baliTnc')?'#004766':clean.classList.contains('v372-makassarGrid')?'#ffffff':'#27313c'],
    ['.bintulu-header','#8e2540'],
    ['.bsc-head','#ffffff'],
    ['.btc-header','#ffffff']
  ];
  for(const [selector,color] of mastheads){
    clean.querySelectorAll(selector).forEach(head=>{
      head.classList.add('v376-print-masthead');
      const ink=document.createElementNS('http://www.w3.org/2000/svg','svg');
      ink.setAttribute('xmlns','http://www.w3.org/2000/svg');
      ink.setAttribute('viewBox','0 0 100 100');
      ink.setAttribute('preserveAspectRatio','none');
      ink.setAttribute('aria-hidden','true');
      ink.setAttribute('class','v376-print-masthead-ink');
      const rect=document.createElementNS('http://www.w3.org/2000/svg','rect');
      rect.setAttribute('x','0');rect.setAttribute('y','0');
      rect.setAttribute('width','100');rect.setAttribute('height','100');
      rect.setAttribute('fill',color);
      ink.appendChild(rect);
      head.insertBefore(ink,head.firstChild);
    });
  }

  const printStylePattern=/\.agenda-a4|\.btc-|\.bsc-|\.stc-|\.bintulu-|\.classic-|\.v370-|\.v372-|\.agenda-template-|@font-face/i;
  const styles=Array.from(document.querySelectorAll('style'))
    .filter(el=>printStylePattern.test(el.textContent||''))
    .map(el=>el.outerHTML).join('\n');
  const base=location.href.replace(/[#?].*$/,'').replace(/[^/]*$/,'');
  const safeBase=base.replace(/&/g,'&amp;').replace(/"/g,'&quot;');
  const eventName=(clean.querySelector('.stc-masthead-center strong,.m26-title,.v372-header-copy strong,.bintulu-brand strong,.classic-headline strong,.bsc-club-name')?.textContent||'Club Meeting Agenda').trim();
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><base href="${safeBase}"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${eventName.replace(/[<&]/g,'')}</title>${styles}
  <style id="v376-safari-safe-a4-print">
    @page{size:A4 portrait;margin:0}
    *,*::before,*::after{box-sizing:border-box}
    html,body{margin:0!important;padding:0!important;min-width:0!important;max-width:none!important;background:#fff!important}
    html{width:100%!important;overflow:auto!important}
    body{display:block!important;position:relative!important;overflow:auto!important;font-family:Montserrat,Arial,sans-serif!important}
    .v376-print-toolbar{display:flex;align-items:center;justify-content:center;gap:12px;padding:14px 18px;background:#092f57;color:#fff;font:600 14px/1.4 Arial,sans-serif}
    .v376-print-toolbar button{border:0;border-radius:9px;background:#2173d6;color:#fff;font:700 14px Arial,sans-serif;padding:11px 17px;cursor:pointer}
    .v376-print-toolbar small{opacity:.86;max-width:480px;line-height:1.45}
    #v376-print-root{width:100%!important;min-width:0!important;margin:0!important;padding:16px 0!important;display:flex!important;justify-content:center!important;align-items:flex-start!important;background:#d9e1eb!important}
    .v376-print-sheet{--v376-print-scale:.946;--v376-print-x:4mm;--v377-print-y:4mm;display:block!important;position:relative!important;flex:none!important;width:208mm!important;height:294mm!important;max-height:294mm!important;overflow:hidden!important;padding:0!important;margin:0!important;background:#fff!important;box-shadow:0 8px 30px rgba(0,0,0,.20)}
    .v376-print-sheet>.agenda-a4-page{position:absolute!important;top:var(--v377-print-y)!important;left:var(--v376-print-x)!important;width:210mm!important;height:297mm!important;min-width:210mm!important;max-width:none!important;min-height:0!important;max-height:none!important;margin:0!important;box-shadow:none!important;border-radius:0!important;overflow:hidden!important;transform:scale(var(--v376-print-scale))!important;transform-origin:top left!important;break-inside:avoid!important;page-break-inside:avoid!important}
    .v376-print-masthead{position:relative!important;isolation:isolate}
    .v376-print-masthead-ink{position:absolute!important;inset:0!important;z-index:-1!important;width:100%!important;height:100%!important;display:block!important;pointer-events:none!important}
    .v376-print-masthead>*:not(.v376-print-masthead-ink){position:relative!important;z-index:1!important}
    .v376-print-masthead img{display:block!important;visibility:visible!important;opacity:1!important}
    @media print{
      @page{size:A4 portrait;margin:0}
      html,body{width:210mm!important;min-width:0!important;max-width:210mm!important;height:296mm!important;max-height:296mm!important;margin:0!important;padding:0!important;overflow:hidden!important;display:block!important;background:#fff!important;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}
      .v376-print-toolbar{display:none!important;height:0!important;margin:0!important;padding:0!important}
      #v376-print-root{display:block!important;position:absolute!important;top:0!important;left:0!important;width:210mm!important;height:296mm!important;max-height:296mm!important;margin:0!important;padding:0!important;overflow:hidden!important;background:#fff!important}
      .v376-print-sheet{width:208mm!important;height:294mm!important;max-height:294mm!important;overflow:hidden!important;box-shadow:none!important;margin:1mm 0 0 1mm!important;break-after:avoid!important;page-break-after:avoid!important}
      .v376-print-sheet>.agenda-a4-page{position:absolute!important;top:var(--v377-print-y)!important;width:210mm!important;height:297mm!important;min-width:210mm!important;max-width:none!important;margin:0!important;overflow:hidden!important;break-before:avoid!important;break-after:avoid!important;page-break-after:avoid!important;transform-origin:top left!important}
      .v376-print-masthead-ink{display:block!important;visibility:visible!important;opacity:1!important}
      .agenda-a4-page,.agenda-a4-page *{visibility:visible!important}
    }
  </style></head><body><div class="v376-print-toolbar"><strong>Full-width, one-page A4 agenda</strong><button type="button" onclick="window.print()">Print / Save PDF</button><small>The club header and globe logo are part of the page. In Safari, uncheck “Print headers and footers” to remove the date, URL and page number printed by the browser.</small></div><main id="v376-print-root"><div class="v376-print-sheet">${clean.outerHTML}</div></main>
</body></html>`;
}

/* ===== function agendaFitPrintPageV375 ===== */
function agendaFitPrintPageV375(popup){
  try{
    const sheet=popup.document.querySelector('.v376-print-sheet');
    const page=sheet?.querySelector('.agenda-a4-page');
    if(!sheet||!page)return false;
    // Do not make the *physical page* 297mm tall: Safari rounds an additional
    // fraction of a millimeter into page 2 (especially with headers on).
    const fullWidth=Math.max(page.offsetWidth,page.scrollWidth,1);
    const fullHeight=Math.max(page.offsetHeight,page.scrollHeight,1);
    const w=sheet.clientWidth, h=sheet.clientHeight;
    // 8 mm total horizontal gutter and 6 mm vertical safety gutter.
    // The agenda grows ~10% over v376 without losing the A4 single-page guard.
    const pxPerMm=w/208||3.7795;
    const scale=Math.max(.5,Math.min(.96,(w-8*pxPerMm)/fullWidth,(h-6*pxPerMm)/fullHeight));
    const left=Math.max(0,(w-fullWidth*scale)/2);
    const top=Math.max(2*pxPerMm,(h-fullHeight*scale)/2);
    sheet.style.setProperty('--v376-print-scale',String(Number(scale.toFixed(5))));
    sheet.style.setProperty('--v376-print-x',`${left.toFixed(2)}px`);
    sheet.style.setProperty('--v377-print-y',`${top.toFixed(2)}px`);
    return true;
  }catch(e){console.warn('Agenda A4 single-page fit',e);return false;}
}

/* ===== function printCommunityAgendaA4 ===== */
function printCommunityAgendaA4(){
  const page=$('agendaGeneratedView')?.querySelector('.agenda-a4-page');
  if(!page){
    const status=$('agendaGenerateStatus');
    if(status){status.className='agenda-generate-status warning';status.textContent='Generate the agenda first, then use PDF / Print.';}
    return;
  }
  // Open synchronously from the user's click so Safari allows the new print tab.
  const popup=window.open('','_blank');
  if(!popup){
    const status=$('agendaGenerateStatus');
    if(status){status.className='agenda-generate-status warning';status.textContent='Safari blocked the one-page print window. Allow pop-ups for this page and try PDF / Print again.';}
    return;
  }
  try{
    popup.document.open();
    popup.document.write(agendaStandalonePrintHtmlV375(page));
    popup.document.close();
  }catch(err){
    console.error('Cannot prepare one-page Agenda print view',err);
    try{popup.close()}catch(_){ }
    const status=$('agendaGenerateStatus');
    if(status){status.className='agenda-generate-status warning';status.textContent='Unable to open the isolated print view. Please try again.';}
    return;
  }
  let started=false;
  const begin=async()=>{
    if(started||popup.closed)return;
    started=true;
    try{
      const imgs=Array.from(popup.document.querySelectorAll('.agenda-a4-page img'));
      await Promise.all(imgs.map(img=>img.complete?Promise.resolve():new Promise(resolve=>{
        img.addEventListener('load',resolve,{once:true});img.addEventListener('error',resolve,{once:true});setTimeout(resolve,2500);
      })));
      try{await Promise.race([popup.document.fonts?.ready||Promise.resolve(),new Promise(r=>setTimeout(r,1200))]);}catch(_){ }
      agendaFitPrintPageV375(popup);
      try{await new Promise(resolve=>popup.requestAnimationFrame(()=>popup.requestAnimationFrame(resolve)));}catch(_){}
      popup.focus();
      // Safari may not permit programmatic print in some pop-up settings.
      // The print tab remains open with a working Print / Save PDF button.
      popup.print();
    }catch(err){console.warn('A4 print automation',err);agendaFitPrintPageV375(popup);}
  };
  if(popup.document.readyState==='complete')setTimeout(begin,90);
  else popup.addEventListener('load',begin,{once:true});
  setTimeout(begin,350);
}

/* ===== function agendaPresentationAutoTemplate ===== */
function agendaPresentationAutoTemplate(record){
  const num=String(record?.clubNumber||'').replace(/\D/g,'').padStart(8,'0');
  const name=normalized(record?.clubName||'');
  if(num==='28680376'||name.includes('balispeakers'))return 'bsc';
  if(num==='00763437'||name.includes('balitoastmasters'))return 'btc';
  return 'universal';
}

/* ===== function agendaPresentationTemplate ===== */
function agendaPresentationTemplate(record){
  return agendaPresentationTemplateChoice==='auto'?agendaPresentationAutoTemplate(record):agendaPresentationTemplateChoice;
}

/* ===== function setAgendaPresentationTemplate ===== */
function setAgendaPresentationTemplate(value){
  agendaPresentationTemplateChoice=['auto','bsc','btc','universal'].includes(value)?value:'auto';
  const record=communityAgendaCurrentRecord();
  renderAgendaPresentationPrototype(record,!!record&&generatedMeetingsV725.has(record.id));
}

/* ===== function agendaPresentationPerson ===== */
function agendaPresentationPerson(value,record){
  return agendaMeetingPersonName(value,record)||agendaPrintValue(value)||'';
}

/* ===== function agendaPresentationSlides ===== */
function agendaPresentationSlides(record,templateKey){
  const t=templateKey||'universal';
  const bsc=t==='bsc',btc=t==='btc';
  const slides=[];
  const add=(type,title,subtitle='',opts={})=>slides.push({type,title,subtitle,...opts});
  const role=(k)=>agendaPresentationPerson(record.roles?.[k],record)||'Unassigned';
  const speakers=(record.speakers||[]).filter(s=>agendaPrintValue(s.name));

  add('welcome',record.clubName||'Toastmasters Meeting',[agendaPrettyDateLong(record.meetingDate),agendaPrintValue(record.theme)?`Theme: ${agendaPrintValue(record.theme)}`:'',record.venue].filter(Boolean).join(' · '),{tone:bsc?'bsc':'section'});
  add('house-rules','House Rules',bsc?'Club-specific rules + agenda QR':'Reusable rules saved per club',{tone:bsc?'bsc':'section',optional:true});
  add('president','President’s Opening',agendaPresentationPerson(record.roles?.president||record.exco?.president,record),{tone:bsc?'bsc':'section'});
  if(agendaPrintValue(record.wordOfDay?.word))add('wod',record.wordOfDay.word,[record.wordOfDay?.pronunciation,record.wordOfDay?.definition].filter(Boolean).join(' · '),{tone:bsc?'bsc':'section'});
  add('ge-intro','General Evaluation Team',role('ge'),{tone:bsc?'bsc':'eval'});
  add('ge-team','GE Team',[`GE ${role('ge')}`,`Grammarian ${role('grammarian')}`,`Ah Counter ${role('ahCounter')}`,`Timer ${role('timer')}`,`Ballot ${role('ballotCounter')}`].join(' · '),{tone:bsc?'bsc':'eval'});
  add('agenda','Meeting Agenda',[`${speakers.length} prepared speaker${speakers.length===1?'':'s'}`,`TTM ${role('ttm')}`,`GE ${role('ge')}`].join(' · '),{tone:bsc?'bsc':'light'});
  add('section','Prepared Speech Session','', {tone:bsc?'bsc':'section'});
  speakers.forEach((sp,i)=>add('speaker',agendaPresentationPerson(sp.name,record),[sp.title,[sp.projectNum,sp.projectName].filter(Boolean).join(' · '),sp.time].filter(Boolean).join(' · '),{tone:bsc?'bsc':'section'}));
  add('timer','Timer’s Report',role('timer'),{tone:bsc?'bsc':'light'});
  add('evaluation','Speech Evaluation',speakers.map(s=>agendaPresentationPerson(s.evaluator,record)).filter(Boolean).join(' · '),{tone:bsc?'bsc':'eval'});
  if(btc){
    speakers.forEach((sp,i)=>add('evaluator',`Speech Evaluation #${i+1}`,[agendaPresentationPerson(sp.evaluator,record),sp.name?`${agendaPresentationPerson(sp.name,record)}’s evaluation`:'' ].filter(Boolean).join(' · '),{tone:'eval'}));
    add('timer','Timer’s Report',role('timer'),{tone:'light'});
  }
  add('break','Break Time',`${agendaBreakMinutes(record)} minutes · Group photo`,{tone:bsc?'bsc':'section'});
  if(btc)add('welcome-back','Welcome Back','',{tone:'section'});
  add('table-topics','Table Topics',`with ${role('ttm')}`,{tone:bsc?'bsc':'light'});
  add('timing','Table Topics Timing','1:00 · 1:30 · 2:00 · max 2:30',{tone:bsc?'bsc':'light'});
  add('topics-content','Table Topics Prompts','Add meeting-specific prompts / images',{tone:bsc?'bsc':'section',manual:true});
  add('timer','Timer’s Report',role('timer'),{tone:bsc?'bsc':'light'});

  if(bsc){
    add('next-theme','Let’s pick the next theme','Add 2–3 candidate themes',{tone:'bsc',manual:true,optional:true});
    add('speech-eval','Speech Evaluation','',{tone:'bsc'});
    add('timer','Timer’s Report',role('timer'),{tone:'bsc'});
    add('vote','Let’s VOTE','',{tone:'bsc'});
    add('ge-report','GE Team Report',[role('ge'),role('grammarian'),role('ahCounter')].join(' · '),{tone:'bsc'});
    add('club-business','Club Business','Announcements / upcoming dates',{tone:'bsc',optional:true});
    add('membership','Toastmasters Membership','Public speaking · communication · leadership',{tone:'bsc',optional:true});
    add('pathways','Pathways™','Communication · Leadership · Projects',{tone:'bsc',optional:true});
    add('join','Interested to join?','Club contacts from reusable club profile',{tone:'bsc',optional:true});
    add('next-theme-result','Next Theme','Selected theme + discussion question',{tone:'bsc',manual:true,optional:true});
    add('hall','Hall of Fame',meetingBallotHallOfFameText(record),{tone:'bsc',secret:true});
    add('group-photo','Group Photo',"Let’s Level Up Together",{tone:'bsc',optional:true});
    add('thanks','Thank you for coming','Next meeting date + optional closing music',{tone:'bsc'});
  }else if(btc){
    add('ge-intro','General Evaluation',`with ${role('ge')}`,{tone:'eval'});
    add('grammarian','Grammarian Report',agendaPresentationPerson(record.roles?.grammarian,record)||'Unassigned',{tone:'eval'});
    add('ah','Ah Counter Report',agendaPresentationPerson(record.roles?.ahCounter,record)||'Unassigned',{tone:'eval'});
    add('ge-report','GE Report',role('ge'),{tone:'eval'});
    add('vote','Time to Vote / Guest Feedback','Reusable club QR codes',{tone:'section',optional:true});
    add('hall','Hall of Fame',meetingBallotHallOfFameText(record),{tone:'section',secret:true});
    add('closing','Closing Remarks',agendaPresentationPerson(record.roles?.president||record.exco?.president,record),{tone:'section'});
    add('thanks','Thanks & See You','',{tone:'section'});
  }else{
    add('ge-report','General Evaluation',role('ge'),{tone:'eval'});
    add('vote','Vote / Feedback','Optional QR codes',{tone:'section',optional:true});
    add('closing','Closing Remarks',agendaPresentationPerson(record.roles?.president||record.exco?.president,record),{tone:'section'});
    add('thanks','Thanks & See You','',{tone:'section'});
  }
  return slides;
}

/* ===== function renderAgendaPresentationPrototype ===== */
function renderAgendaPresentationPrototype(record,generated){
  const slidesEl=$('agendaSlideOutline'),summary=$('agendaPresentationSummary'),modules=$('agendaPresentationModules'),select=$('agendaPresentationTemplate');
  if(!slidesEl||!summary||!modules)return;
  if(select)select.value=agendaPresentationTemplateChoice;
  if(!record){
    summary.innerHTML=''; modules.innerHTML=''; slidesEl.innerHTML='<div class="agenda-presentation-empty">Select or import a meeting to build the presentation storyboard.</div>'; return;
  }
  const key=agendaPresentationTemplate(record),meta=AGENDA_PRESENTATION_TEMPLATES[key]||AGENDA_PRESENTATION_TEMPLATES.universal;
  const deck=agendaPresentationSlides(record,key);
  const autoCount=deck.filter(s=>!s.manual).length,manualCount=deck.filter(s=>s.manual).length;
  summary.innerHTML=`<div class="agenda-presentation-stat"><span>Club preset</span><strong>${esc(meta.name)}</strong></div><div class="agenda-presentation-stat"><span>Generated storyboard</span><strong>${deck.length} slides</strong></div><div class="agenda-presentation-stat"><span>Automation</span><strong>${autoCount} auto · ${manualCount} input</strong></div>`;
  modules.innerHTML=`<div class="agenda-module-group"><div class="agenda-module-group-head"><strong>Shared meeting engine</strong><small>Reusable across clubs</small></div><div class="agenda-module-pills">${meta.shared.map(x=>`<span class="agenda-module-pill">${esc(x)}</span>`).join('')}</div></div><div class="agenda-module-group"><div class="agenda-module-group-head"><strong>${esc(meta.name)} modules</strong><small>Template-specific</small></div><div class="agenda-module-pills">${meta.club.map(x=>`<span class="agenda-module-pill club">${esc(x)}</span>`).join('')}${meta.manual.map(x=>`<span class="agenda-module-pill manual">${esc(x)}</span>`).join('')}</div></div>`;
  if(!generated){slidesEl.innerHTML='<div class="agenda-presentation-empty">Generate the agenda first. The presentation prototype will use that same confirmed meeting record.</div>';return;}
  slidesEl.innerHTML=deck.map((s,i)=>{const shownSubtitle=s.secret?(s.subtitle&&s.subtitle!=='Ballot results pending'?'Results ready · hidden until slide is shown':'Waiting for ballot results'):s.subtitle;return `<div class="agenda-slide-card tone-${esc(s.tone||'section')} ${s.manual?'is-manual':''} ${s.optional&&!s.manual?'is-optional':''} ${s.secret?'is-secret':''}" ${s.secret?`onclick="showAgendaSecretSlide(${i})" title="Click to show this live result slide"`:''}><div class="slide-mini"><strong>${esc(s.title||'')}</strong>${shownSubtitle?`<small>${esc(shownSubtitle)}</small>`:''}</div><span class="slide-no">${String(i+1).padStart(2,'0')}</span><span class="slide-type">${esc(s.type||'slide')}</span></div>`;}).join('');
}

/* ===== function agendaMeetingToolsStore ===== */
function agendaMeetingToolsStore(){
  if(!db.database)ensureCentralDatabase(db);
  if(!db.database.meetingTools||typeof db.database.meetingTools!=='object')db.database.meetingTools={};
  return db.database.meetingTools;
}

/* ===== function agendaMeetingToolData ===== */
function agendaMeetingToolData(record,create=true){
  if(!record)return null;const store=agendaMeetingToolsStore();
  if(!store[record.id]&&create)store[record.id]={topics:[],ballots:[],timerLog:[],ballotPublished:false,ballotPublishedAt:''};
  const data=store[record.id]||null;
  if(data){if(!Array.isArray(data.topics))data.topics=[];if(!Array.isArray(data.ballots))data.ballots=[];if(!Array.isArray(data.timerLog))data.timerLog=[];if(typeof data.ballotPublished!=='boolean')data.ballotPublished=false;if(typeof data.ballotPublishedAt!=='string')data.ballotPublishedAt='';}
  return data;
}

/* ===== function syncAgendaPresentationResults ===== */
function syncAgendaPresentationResults(record){
  if(!record)return;renderMeetingToolsMeetingSummary(record);renderAgendaPresentationPrototype(record,generatedMeetingsV725.has(record.id));
}

/* ===== function closeAgendaSecretSlide ===== */
function closeAgendaSecretSlide(){const overlay=$('agendaSecretSlideOverlay');if(overlay){overlay.classList.remove('active');overlay.setAttribute('aria-hidden','true');}}

/* ===== function showAgendaSecretSlide ===== */
function showAgendaSecretSlide(index){
  const record=communityAgendaCurrentRecord();if(!record)return;const key=agendaPresentationTemplate(record),deck=agendaPresentationSlides(record,key),slide=deck[index];if(!slide)return;
  const overlay=$('agendaSecretSlideOverlay'),content=$('agendaSecretSlideContent');if(!overlay||!content)return;
  content.innerHTML=`<strong>${esc(slide.title||'')}</strong>${slide.subtitle?`<p>${esc(slide.subtitle)}</p>`:''}`;overlay.classList.add('active');overlay.setAttribute('aria-hidden','false');
}

/* ===== function renderAgendaMeetingTools ===== */
function renderAgendaMeetingTools(record){
  renderMeetingToolsMeetingSelector();
  const timerPerson=$('meetingTimerPerson'),timerPreset=$('meetingTimerPreset'),timerRole=$('meetingTimerRole');if(!timerPerson||!timerPreset)return;
  if(!record){timerPerson.innerHTML='<option>No meeting selected</option>';timerPreset.innerHTML='';return;}
  if(meetingTimerState.recordId!==record.id)meetingTimerResetState(record);
  const candidates=meetingTimerCandidates(record);timerPerson.innerHTML=`<option value="">Choose person / role</option>`+candidates.map(c=>{const sp=(record.speakers||[]).findIndex(s=>normalized(agendaMeetingPersonName(s.name,record)||s.name)===normalized(c.name));return `<option value="${esc(c.name)}" ${sp>=0?`data-speaker-index="${sp}"`:''}>${esc(c.label)}</option>`;}).join('');
  const presets=meetingTimerPresets(record);timerPreset.innerHTML=presets.map(p=>`<option value="${esc(p.id)}">${esc(p.label)}</option>`).join('');timerPreset.value=presets.some(p=>p.id===meetingTimerState.preset)?meetingTimerState.preset:'prepared';meetingTimerPresetChanged(timerPreset.value);
  if(timerRole)timerRole.textContent=record.roles?.timer&&!agendaIsPlaceholder(record.roles.timer)?`Meeting Timer · ${agendaMeetingPersonName(record.roles.timer,record)||record.roles.timer}`:'Uses standard Toastmasters timing presets';
  renderMeetingTimerLog(record);renderMeetingBallot(record);updateMeetingTimerDisplay();
}

/* ===== function renderCommunityAgendaRecord ===== */
function renderCommunityAgendaRecord(){
  const record=communityAgendaCurrentRecord();
  const summary=$('agendaRecordSummary'),validation=$('agendaValidation'),agenda=$('agendaGeneratedView'),slides=$('agendaSlideOutline');
  if(!summary||!validation||!agenda||!slides)return;
  if(!record){
    summary.innerHTML='<div class="agenda-empty-state">Choose a club or paste a WhatsApp roster to start a meeting.</div>';
    validation.innerHTML='';
    agenda.innerHTML='<div class="agenda-empty-state">Your A4 agenda preview will appear here.</div>';
    slides.innerHTML='<div class="agenda-presentation-empty">Select or import a meeting to build the presentation storyboard.</div>';
    const ps=$('agendaPresentationSummary'),pm=$('agendaPresentationModules'); if(ps)ps.innerHTML=''; if(pm)pm.innerHTML='';
    document.querySelectorAll('[data-agenda-template-choice]').forEach(btn=>btn.classList.remove('active'));
    const styleSelect=$('agendaVisualStyle');if(styleSelect)styleSelect.value=agendaVisualStyleChoice;
    renderAgendaMeetingTools(null);
    const genStatus=$('agendaGenerateStatus');
    const genButton=$('agendaGenerateButton');
    if(genStatus){genStatus.className='agenda-generate-status';genStatus.textContent='Select, import or create a meeting to begin.';}
    if(genButton)genButton.disabled=true;
    renderAgendaRecordEditor(null);
    return;
  }
  const selectedClub=(db.clubs||[]).find(c=>normalized(c.number)===normalized(record.clubNumber));
  if(selectedClub)agendaRefreshRecordClubData(record,selectedClub);
  record.template=agendaTemplateKey(record.template||agendaClubTemplate(record.clubNumber));
  const styleSelect=$('agendaVisualStyle');if(styleSelect)styleSelect.value=agendaVisualStyleChoice;
   const styleNote=$('agendaVisualStyleNote');if(styleNote)styleNote.textContent=agendaStyleDescriptionV374(record);
  const confirmedSpeakers=(record.speakers||[]).length;
  const coreAssigned=['tom','ge','ttm','timer','saa'].filter(k=>!agendaIsPlaceholder(record.roles?.[k])).length;
  summary.innerHTML=`
    <div class="agenda-record-hero">
      <span>${esc(record.clubName)} · ${esc(record.area||'')} · CURRENT MEETING</span>
      <strong>${esc(record.theme||agendaPrettyDate(record.meetingDate)||'Meeting draft')}</strong>
      <small>${esc(agendaPrettyDate(record.meetingDate))} · ${esc(record.startTime||'Time TBA')} ${esc(record.timezone||'')} · ${esc(record.venue||'Venue TBA')}${record.theme?'':` · Theme optional`}</small>
      <div class="agenda-record-grid">
        <div class="agenda-record-item"><span>Speakers</span><strong>${confirmedSpeakers}</strong></div>
        <div class="agenda-record-item"><span>Core roles</span><strong>${coreAssigned}/5</strong></div>
        <div class="agenda-record-item"><span>WOD</span><strong>${esc(record.wordOfDay?.word||'—')}</strong></div>
        <div class="agenda-record-item"><span>Template</span><strong>${esc((AGENDA_TEMPLATES[record.template]?.label||'Regular').replace(' Speakers',' spk'))}</strong></div>
      </div>
    </div>`;

  renderAgendaRecordEditor(record);
  const previewTemplateSelect=$('agendaPreviewTemplateSelect');if(previewTemplateSelect)previewTemplateSelect.value=record.template;
  document.querySelectorAll('[data-agenda-template-choice]').forEach(btn=>btn.classList.toggle('active',btn.dataset.agendaTemplateChoice===record.template));

  const warnings=agendaValidateMeeting(record);
  record.warnings=warnings;
  validation.innerHTML=warnings.length
    ? warnings.map(w=>`<span class="agenda-validation-chip warn">${esc(w)}</span>`).join('')
    : '<span class="agenda-validation-chip ok">Ready to generate</span>';

  const generated=generatedMeetingsV725.has(record.id);
  const genStatus=$('agendaGenerateStatus');
  const genButton=$('agendaGenerateButton');
  if(genButton){genButton.disabled=false;genButton.textContent=generated?'Regenerate agenda':'Generate agenda';}
  if(genStatus && !generated){
    genStatus.className=`agenda-generate-status ${warnings.length?'warning':''}`;
    genStatus.textContent=warnings.length
      ? `Review the ${warnings.length} validation item${warnings.length===1?'':'s'} above, then generate when you are satisfied.`
      : 'Record looks ready. Click Generate agenda to create both outputs.';
  }

  agenda.innerHTML=generated
    ? agendaA4HTML(record)
    : '<div class="agenda-awaiting-generate agenda-awaiting-generate-v253"><div><strong>Preview not generated yet</strong><span>Save any changes, then generate the club-specific A4 agenda.</span><button class="btn primary" type="button" onclick="generateCommunityAgenda()">Generate agenda</button></div></div>';

  renderAgendaPresentationPrototype(record,generated);
  renderAgendaMeetingTools(record);
}

/* ===== function igAgendaTheme ===== */
function igAgendaTheme(clubNumber,dateISO){const r=agendaStore().find(x=>normalized(x.clubNumber)===normalized(clubNumber)&&String(x.meetingDate||'')===dateISO);return agendaIsPlaceholder(r?.theme)?'':String(r?.theme||'').trim()}

/* ===== script v319-agenda-badge-reset-fix ===== */
(function(){
  /* Always canonicalize every prepared-speaker Pathway before the final row reaches the DOM. */
  const previousAgendaSpeakerRenderer = window.agendaSpeakerEditorHTML || (typeof agendaSpeakerEditorHTML==='function' ? agendaSpeakerEditorHTML : null);
  if(typeof previousAgendaSpeakerRenderer==='function'){
    const finalAgendaSpeakerRenderer=function(record){
      let dataChanged=false;
      (record?.speakers||[]).forEach(s=>{
        if(!s)return;
        const canonical=canonicalPathwayName(s.pathway||'');
        if(canonical && canonical!==s.pathway){s.pathway=canonical;dataChanged=true;}
      });
      const html=previousAgendaSpeakerRenderer(record);
      const box=document.createElement('div');
      box.innerHTML=html;
      [...box.querySelectorAll('.agenda-speaker-edit-row')].forEach((row,i)=>{
        const input=row.querySelector('.agenda-sp-pathway');
        const shell=input?.closest('.agenda-sp-pathway-wrap');
        if(!input||!shell)return;
        const speaker=(record?.speakers||[])[i]||{};
        const hit=typeof resolveMemberIdentity==='function' ? resolveMemberIdentity(speaker.name||'',record?.clubNumber||'') : null;
        const saved=hit?.member && typeof memberPathway==='function' ? memberPathway(hit.member) : '';
        const canonical=canonicalPathwayName(input.value||speaker.pathway||saved||'');
        if(canonical)input.value=canonical;
        shell.querySelectorAll('.pathway-badge-slot').forEach(el=>el.remove());
        const badge=canonical ? pathwayBadgeHTML(canonical) : '';
        if(badge)input.insertAdjacentHTML('beforebegin',badge);
      });
      if(dataChanged){try{saveData();}catch(_){}}
      return box.innerHTML;
    };
    window.agendaSpeakerEditorHTML=finalAgendaSpeakerRenderer;
    try{agendaSpeakerEditorHTML=finalAgendaSpeakerRenderer;}catch(_){ }
  }

  function resetAgendaWorkspaceFromImport(){
    if(window.hdgV725?.confirmTimer(resetAgendaWorkspaceFromImport))return;
    generatedMeetingsV725.delete(communityAgendaCurrentRecord()?.id);
    selectCommunityAgendaMeeting('');
    const paste=$('agendaRosterPaste');
    const club=$('agendaImportClub');
    const meeting=$('agendaMeetingSelect');
    if(paste)paste.value='';
    if(club)club.value='';
    if(meeting)meeting.value='';
    const status=$('agendaImportStatus');
    if(status){
      status.className='agenda-import-status';
      status.textContent='Paste a WhatsApp roster, choose a club, or start a meeting manually.';
    }
    renderCommunityAgendaPrototype(true);
  }
  window.resetAgendaWorkspaceFromImport=resetAgendaWorkspaceFromImport;
  window.clearAgendaPaste=resetAgendaWorkspaceFromImport;

  function bindEmptyRosterReset(){
    const paste=$('agendaRosterPaste');
    if(!paste||paste.dataset.v319EmptyResetBound)return;
    paste.dataset.v319EmptyResetBound='1';
    paste.addEventListener('input',()=>{
      if(!paste.value.trim())resetAgendaWorkspaceFromImport();
    });
  }
  document.addEventListener('DOMContentLoaded',bindEmptyRosterReset);
  setTimeout(bindEmptyRosterReset,0);
})();

/* ===== script v322-agenda-dictionary-script ===== */
(function(){
  const agendaDictionaryState={token:0,timer:null,lastAutoKey:''};
  function lookupStatusEl(){return document.getElementById('agendaWordLookupStatus');}
  function setLookupStatus(message,type=''){
    const el=lookupStatusEl();
    if(!el)return;
    el.className='agenda-word-lookup-note'+(type?` ${type}`:'');
    el.textContent=message||'Search online for IPA, part of speech and definition when needed.';
  }
  function dictionaryFields(){
    return {
      word:document.getElementById('agendaEditWord'),
      pron:document.getElementById('agendaEditWordPron'),
      def:document.getElementById('agendaEditWordDef')
    };
  }
  function cleanWord(value){
    return String(value||'').trim().replace(/^['"“”‘’]+|['"“”‘’]+$/g,'');
  }
  function firstNonEmpty(arr){
    return (arr||[]).find(v=>String(v||'').trim())||'';
  }
  function parseDictionaryResult(rows,word){
    if(!Array.isArray(rows)||!rows.length)throw new Error('No dictionary result found.');
    const entry=rows[0]||{};
    const phonetic=firstNonEmpty((entry.phonetics||[]).map(p=>p?.text));
    let part='';
    let definition='';
    let example='';
    for(const meaning of (entry.meanings||[])){
      if(!part && meaning?.partOfSpeech)part=String(meaning.partOfSpeech);
      const defObj=(meaning?.definitions||[]).find(d=>String(d?.definition||'').trim());
      if(defObj){
        if(!definition)definition=String(defObj.definition||'').trim();
        if(!example && defObj.example)example=String(defObj.example||'').trim();
      }
      if(definition)break;
    }
    const pronunciation=[phonetic,part].filter(Boolean).join(' · ');
    const compactDefinition=example && definition ? `${definition} Example: ${example}` : (definition||`Definition not returned for ${word}.`);
    return {pronunciation,definition:compactDefinition};
  }
  async function lookupWord(force=false){
    const fields=dictionaryFields();
    if(!fields.word)return false;
    const word=cleanWord(fields.word.value);
    if(!word){setLookupStatus('Search online for IPA, part of speech and definition when needed.');return false;}
    const hasPron=!!String(fields.pron?.value||'').trim();
    const hasDef=!!String(fields.def?.value||'').trim();
    if(!force && hasPron && hasDef){setLookupStatus('Definition already filled. You can still look it up again if needed.','success');return true;}
    const token=++agendaDictionaryState.token;
    setLookupStatus(`Looking up “${word}” online…`,'loading');
    try{
      const response=await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`,{headers:{'Accept':'application/json'}});
      if(!response.ok)throw new Error(`Dictionary lookup failed (${response.status}).`);
      const rows=await response.json();
      if(token!==agendaDictionaryState.token)return false;
      const parsed=parseDictionaryResult(rows,word);
      if(fields.pron && (!fields.pron.value.trim()||force))fields.pron.value=parsed.pronunciation;
      if(fields.def && (!fields.def.value.trim()||force))fields.def.value=parsed.definition;
      const record=(typeof communityAgendaCurrentRecord==='function')?communityAgendaCurrentRecord():null;
      if(record){
        record.wordOfDay=record.wordOfDay||{};
        record.wordOfDay.word=word;
        record.wordOfDay.pronunciation=(fields.pron?.value||'').trim();
        record.wordOfDay.definition=(fields.def?.value||'').trim();
        if(typeof saveData==='function')saveData();
        if(typeof renderCommunityAgendaRecord==='function' && generatedMeetingsV725.has(record.id)){
          renderCommunityAgendaRecord();
        }
      }
      setLookupStatus(`Definition loaded for “${word}”.`,'success');
      return true;
    }catch(err){
      console.error('Word of the Day lookup failed:',err);
      setLookupStatus(`Could not fetch the definition for “${word}”. You can still type it manually.`,'error');
      return false;
    }
  }
  window.agendaLookupWordOfDay=lookupWord;
  window.agendaMaybeLookupWordOfDay=function(force=false){
    const fields=dictionaryFields();
    if(!fields.word)return false;
    const word=cleanWord(fields.word.value);
    if(!word){setLookupStatus('Search online for IPA, part of speech and definition when needed.');return false;}
    const missing=!String(fields.pron?.value||'').trim() || !String(fields.def?.value||'').trim();
    if(!force && !missing){setLookupStatus('Definition already filled. You can still look it up again if needed.','success');return false;}
    clearTimeout(agendaDictionaryState.timer);
    agendaDictionaryState.timer=setTimeout(()=>lookupWord(force), force?0:450);
    return true;
  };

  const originalRenderAgendaRecordEditor=(typeof renderAgendaRecordEditor==='function')?renderAgendaRecordEditor:null;
  if(originalRenderAgendaRecordEditor){
    window.renderAgendaRecordEditor=function(record){
      originalRenderAgendaRecordEditor(record);
      setTimeout(()=>{
        const fields=dictionaryFields();
        if(!fields.word)return;
        const word=cleanWord(fields.word.value);
        if(!word){setLookupStatus('Search online for IPA, part of speech and definition when needed.');return;}
        const autoKey=`${record?.id||'none'}::${word}`;
        const missing=!String(fields.pron?.value||'').trim() || !String(fields.def?.value||'').trim();
        if(missing && agendaDictionaryState.lastAutoKey!==autoKey){
          agendaDictionaryState.lastAutoKey=autoKey;
          window.agendaMaybeLookupWordOfDay(false);
        }else if(!missing){
          setLookupStatus('Definition already filled. You can still look it up again if needed.','success');
        }
      },0);
    };
  }
})();

/* ===== script v344-agenda-slides-topics-script ===== */
(function(){
  const $=id=>document.getElementById(id);
  const clampCount=v=>Math.max(8,Math.min(10,Number(v)||8));
  const fallbackPrompt='What does this picture make you think of?';

  /* Persist the picture board in the same meeting-tools record used by Timer and Ballot. */
  const baseToolData=window.agendaMeetingToolData;
  if(typeof baseToolData==='function'){
    window.agendaMeetingToolData=function(record,create=true){
      const data=baseToolData(record,create);
      if(data){
        if(!data.tableTopicsBoard||typeof data.tableTopicsBoard!=='object')data.tableTopicsBoard={count:8,items:[]};
        data.tableTopicsBoard.count=clampCount(data.tableTopicsBoard.count);
        if(!Array.isArray(data.tableTopicsBoard.items))data.tableTopicsBoard.items=[];
        while(data.tableTopicsBoard.items.length<data.tableTopicsBoard.count)data.tableTopicsBoard.items.push({image:'',prompt:''});
        if(data.tableTopicsBoard.items.length>10)data.tableTopicsBoard.items=data.tableTopicsBoard.items.slice(0,10);
      }
      return data;
    };
  }
  function topicData(record){
    if(!record)return {count:8,items:[]};
    const data=window.agendaMeetingToolData(record,true);return data?.tableTopicsBoard||{count:8,items:[]};
  }
  function saveAndRefresh(record){
    if(typeof saveData==='function')saveData();
    renderAgendaTableTopicsTool(record);
    if(typeof renderAgendaPresentationPrototype==='function')renderAgendaPresentationPrototype(record,generatedMeetingsV725.has(record?.id));
  }
  window.renderAgendaTableTopicsTool=function(record){
    const grid=$('agendaTableTopicsGrid'),countSel=$('agendaTopicPictureCount');if(!grid)return;
    if(!record){grid.innerHTML='<div class="small">Select or create a meeting first.</div>';return;}
    const board=topicData(record),count=clampCount(board.count);if(countSel)countSel.value=String(count);
    grid.innerHTML=Array.from({length:count},(_,i)=>{
      const it=board.items[i]||{image:'',prompt:''},img=it.image?`<img src="${it.image}" alt="Table Topics picture ${i+1}">`:`<div class="agenda-topic-placeholder"><b>+</b><span>Add picture</span></div>`;
      return `<article class="agenda-topic-tile"><label class="agenda-topic-image" for="agendaTopicFile${i}">${img}<span class="agenda-topic-index">${String(i+1).padStart(2,'0')}</span>${it.image?'<span class="agenda-topic-change">Change</span>':''}</label><input class="agenda-topic-file" id="agendaTopicFile${i}" type="file" accept="image/*" onchange="agendaTopicPicturePicked(${i},this.files?.[0])"><div class="agenda-topic-copy"><input value="${esc(it.prompt||'')}" placeholder="Optional prompt / question" oninput="agendaTopicPromptChanged(${i},this.value)"></div></article>`;
    }).join('');
  };
  window.agendaSetTopicPictureCount=function(value){
    const record=communityAgendaCurrentRecord();if(!record)return;const board=topicData(record);board.count=clampCount(value);while(board.items.length<board.count)board.items.push({image:'',prompt:''});saveAndRefresh(record);
  };
  window.agendaTopicPromptChanged=function(index,value){
    const record=communityAgendaCurrentRecord();if(!record)return;const board=topicData(record);board.items[index]=board.items[index]||{image:'',prompt:''};board.items[index].prompt=String(value||'');if(typeof saveData==='function')saveData();
  };
  function compressedDataUrl(file){
    return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=reject;reader.onload=()=>{const img=new Image();img.onerror=reject;img.onload=()=>{const maxW=900,maxH=620,scale=Math.min(1,maxW/img.width,maxH/img.height),w=Math.max(1,Math.round(img.width*scale)),h=Math.max(1,Math.round(img.height*scale)),canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,w,h);resolve(canvas.toDataURL('image/jpeg',.78));};img.src=reader.result;};reader.readAsDataURL(file);});
  }
  window.agendaTopicPicturePicked=async function(index,file){
    if(!file)return;const record=communityAgendaCurrentRecord();if(!record)return;
    try{const board=topicData(record);board.items[index]=board.items[index]||{image:'',prompt:''};board.items[index].image=await compressedDataUrl(file);saveAndRefresh(record);}catch(err){console.error(err);alert('That picture could not be loaded. Try a JPG or PNG image.');}
  };
  window.agendaClearTopicPictureBoard=function(){
    const record=communityAgendaCurrentRecord();if(!record)return;if(!confirm('Clear all Table Topics pictures and prompts for this meeting?'))return;const board=topicData(record);board.items=Array.from({length:board.count},()=>({image:'',prompt:''}));saveAndRefresh(record);
  };

  /* Replace the old manual Table Topics placeholder with a visual homepage + prompt slides whenever the board has content. */
  const baseSlides=window.agendaPresentationSlides;
  if(typeof baseSlides==='function'){
    window.agendaPresentationSlides=function(record,templateKey){
      const deck=baseSlides(record,templateKey),board=topicData(record),items=(board.items||[]).slice(0,clampCount(board.count));
      const filled=items.map((it,i)=>({...it,index:i})).filter(it=>it.image||String(it.prompt||'').trim());
      if(!filled.length)return deck;
      const oldIndex=deck.findIndex(s=>s.layout==='topics-content'||s.type==='manual input'&&/table topics/i.test(s.eyebrow||s.title||''));
      const boardSlide={layout:'topics-board',type:'table topics picture board',eyebrow:'TABLE TOPICS',title:'Choose a picture',subtitle:'Pick a picture and speak from what it brings to mind.',tone:templateKey==='bsc'?'bsc':'section',topicItems:items};
      const prompts=filled.map(it=>({layout:'topic-prompt',type:'table topics prompt',eyebrow:'TABLE TOPICS',title:String(it.prompt||'').trim()||fallbackPrompt,tone:templateKey==='bsc'?'bsc':'section',topicItem:it,topicIndex:it.index}));
      if(oldIndex>=0)deck.splice(oldIndex,1,boardSlide,...prompts);else deck.push(boardSlide,...prompts);
      return deck;
    };
  }

  /* Make live presentation board interactive. */
  const baseRenderSlide=window.renderClubPresentationSlide;
  if(typeof baseRenderSlide==='function'){
    window.renderClubPresentationSlide=function(){
      baseRenderSlide();
      try{
        const {record,deck}=clubPresentationDeck();const slide=deck?.[clubPresentationState.index];const content=document.querySelector('#clubPresentationSlide .club-present-content');if(!slide||!content)return;
        if(slide.layout==='topics-board'){
          const items=(slide.topicItems||[]),many=items.length>8?' many':'';
          content.innerHTML=`<div class="club-present-topic-board"><span class="club-present-eyebrow">TABLE TOPICS</span><h1>${esc(slide.title||'Choose a picture')}</h1><div class="club-present-topic-grid${many}">${items.map((it,i)=>`<button class="club-present-topic-tile" type="button" onclick="clubPresentationOpenTopic(${i})">${it.image?`<img src="${it.image}" alt="Picture ${i+1}">`:'<div class="club-present-topic-placeholder">?</div>'}<span class="topic-num">${i+1}</span></button>`).join('')}</div></div>`;
        }else if(slide.layout==='topic-prompt'){
          const it=slide.topicItem||{},i=Number(slide.topicIndex)||0;
          content.innerHTML=`<div class="club-present-topic-prompt"><div class="club-present-topic-image-large">${it.image?`<img src="${it.image}" alt="Table Topics picture ${i+1}">`:'<div class="club-present-topic-placeholder">Picture ${i+1}</div>'}</div><div class="club-present-topic-question"><span>PICTURE ${String(i+1).padStart(2,'0')}</span><h1>${esc(slide.title||fallbackPrompt)}</h1><div class="club-present-topic-timing">Green 1:00 · Yellow 1:30 · Red 2:00</div><button class="club-present-topic-back" type="button" onclick="clubPresentationBackToTopics()">← Back to picture board</button></div></div>`;
        }
      }catch(err){console.error('Table Topics live slide enhancement failed',err);}
    };
  }
  window.clubPresentationOpenTopic=function(topicIndex){
    try{const {deck}=clubPresentationDeck();const idx=deck.findIndex(s=>s.layout==='topic-prompt'&&Number(s.topicIndex)===Number(topicIndex));if(idx>=0){clubPresentationState.index=idx;renderClubPresentationSlide();}}
    catch(err){console.error(err);}
  };
  window.clubPresentationBackToTopics=function(){
    try{const {deck}=clubPresentationDeck();const idx=deck.findIndex(s=>s.layout==='topics-board');if(idx>=0){clubPresentationState.index=idx;renderClubPresentationSlide();}}
    catch(err){console.error(err);}
  };

  /* Keep editor and visual tool in sync whenever the agenda panel rerenders. */
  const baseRenderRecord=window.renderCommunityAgendaRecord;
  if(typeof baseRenderRecord==='function'){
    window.renderCommunityAgendaRecord=function(){const result=baseRenderRecord.apply(this,arguments);try{const r=communityAgendaCurrentRecord();renderAgendaTableTopicsTool(r);const b=$('agendaGenerateButton');if(b)b.textContent=(r&&generatedMeetingsV725.has(r.id))?'Regenerate agenda':'Generate agenda';}catch(_){}return result;};
  }

  /* One Generate action now creates both outputs and opens Slides automatically. */
  const baseGenerate=window.generateCommunityAgenda;
  if(typeof baseGenerate==='function'){
    window.generateCommunityAgenda=function(){
      const result=baseGenerate.apply(this,arguments);
      try{
        const presentation=document.querySelector('.agenda-presentation-generator');if(presentation)presentation.open=true;
        const record=communityAgendaCurrentRecord();renderAgendaTableTopicsTool(record);if(typeof renderAgendaPresentationPrototype==='function')renderAgendaPresentationPrototype(record,true);
        const status=$('agendaGenerateStatus');if(status&&status.classList.contains('success'))status.textContent='Agenda and slides generated successfully. The A4 preview and presentation storyboard are ready below.';
      }catch(err){console.error('Agenda + Slides post-generation step failed',err);}
      return result;
    };
  }

  document.addEventListener('DOMContentLoaded',()=>{try{renderAgendaTableTopicsTool(communityAgendaCurrentRecord());const b=$('agendaGenerateButton');if(b)b.textContent='Generate agenda';}catch(_){}});
})();

/* ===== script v371-agenda-template-library ===== */
(function(){
  const BUILTIN=[{"id":"stc","name":"Maroon Masthead · Blue Programme","club":"Surabaya Toastmasters Club","category":"Modern structured","summary":"Maroon header, officer sidebar, blue programme bands.","sourceFiles":["STC Agenda - 20260506 May 6, 2026 copy.pdf","STC Agenda - 20260708 July 08, 2026 copy.pdf"],"preview":"data:image/jpeg;base64,REMOVED_IMAGE","addedFrom":"PDF examples supplied 4 Nov 2026","default":false,"requiredLogo":"toastmastersGlobePng3Color"},{"id":"bintulu","name":"Maroon Minimal · Officer Column","club":"Bintulu Speakers Club","category":"Minimal structured","summary":"Slim maroon branding with a narrow officer column.","sourceFiles":["BSC Agenda - 04 November 2026.pdf"],"preview":"data:image/jpeg;base64,REMOVED_IMAGE","addedFrom":"PDF example supplied 4 Nov 2026","default":false,"requiredLogo":"toastmastersGlobePng3Color"},{"id":"btcClassic","name":"Monochrome Classic · Time Grid","club":"Bali Toastmasters Club","category":"Classic table","summary":"Black-and-white timetable with duration and officer columns.","sourceFiles":["BTC14Feb.pdf"],"preview":"data:image/jpeg;base64,REMOVED_IMAGE","addedFrom":"PDF example supplied 4 Nov 2026","default":false,"requiredLogo":"toastmastersGlobePng3Color"},{"id":"stcFlipped","name":"Deep Blue Masthead · Maroon Programme","club":"Surabaya Toastmasters Club","category":"Modern structured · Inverted STC","summary":"Existing STC layout with inverted blue masthead and maroon programme bands.","sourceFiles":[],"preview":"","default":false,"requiredLogo":"toastmastersGlobePng3Color","kind":"built-in","createdAt":"2026-11-09"},{"id":"bsc","name":"Peach Editorial · Meeting Timeline","club":"Bali Speakers Club","category":"Modern editorial","summary":"Soft peach editorial agenda with timeline-style rows.","sourceFiles":[],"preview":"","addedFrom":"Earlier club design reference","default":false,"requiredLogo":"toastmastersGlobePng3Color"},{"id":"btc","name":"Blue Structured · Session Table","club":"Bali Toastmasters Club","category":"Table-driven","summary":"Blue session table with clear role assignments.","sourceFiles":[],"preview":"","addedFrom":"Earlier club design reference","default":false,"requiredLogo":"toastmastersGlobePng3Color"},{"id":"mbtc2026","name":"Charcoal & Teal · Word Sidebar","club":"Magical-Bali Toastmasters Club","category":"Word-first timetable","summary":"Charcoal masthead and dedicated Word of the Day sidebar.","sourceFiles":["17 April Meeting Agenda MBTC(1).pdf"],"preview":"data:image/jpeg;base64,REMOVED_IMAGE","default":false,"requiredLogo":"toastmastersGlobePng3Color","kind":"built-in","createdAt":"2026-11-04"},{"id":"mbtc2025","name":"Burgundy Anniversary · Navy Programme","club":"Magical-Bali Toastmasters Club","category":"Celebration programme","summary":"Anniversary layout with burgundy blocks and navy header.","sourceFiles":["21 March Agenda(1).pdf"],"preview":"data:image/jpeg;base64,REMOVED_IMAGE","default":false,"requiredLogo":"toastmastersGlobePng3Color","kind":"built-in","createdAt":"2026-11-04"},{"id":"baliTnc","name":"Navy & Gold · Workshop Sheet","club":"Bali Trainers & Coaches Toastmasters Club","category":"Education-first programme","summary":"Navy masthead, gold details, educational programme.","sourceFiles":["BT&C Agenda - 17 Oct 2026(1).pdf"],"preview":"data:image/jpeg;base64,REMOVED_IMAGE","default":false,"requiredLogo":"toastmastersGlobePng3Color","kind":"built-in","createdAt":"2026-11-04"},{"id":"makassarGrid","name":"Pale Blue · Detailed Programme Grid","club":"Makassar Toastmasters Club","category":"Detailed formal grid","summary":"Fine-ruled programme table and pale-blue section bands.","sourceFiles":["PHOTO-2026-10-14-16-22-04(1).jpg"],"preview":"data:image/jpeg;base64,REMOVED_IMAGE","default":false,"requiredLogo":"toastmastersGlobePng3Color","kind":"built-in","createdAt":"2026-11-04"}];
  let initialized=false;
  const validStyleIds=new Set(BUILTIN.map(x=>x.id));
  const e=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function store(){
    if(typeof db==='undefined'||!db?.database)return null;
    const d=db.database;
    if(!Array.isArray(d.agendaTemplateLibrary))d.agendaTemplateLibrary=[];
    if(!Array.isArray(d.agendaTemplateReferences))d.agendaTemplateReferences=[];
    // Remove only the retired built-in picker entry; preserve saved historical agendas.
    d.agendaTemplateLibrary=d.agendaTemplateLibrary.filter(x=>x?.id!=='ubudClassic');
    const existing=new Set(d.agendaTemplateLibrary.map(x=>x?.id));
    for(const base of BUILTIN){
      if(existing.has(base.id)){
        const row=d.agendaTemplateLibrary.find(x=>x.id===base.id);
        // Keep user-authored notes and labels, but repair absent official preview/source metadata.
        if(row&&!row.preview)row.preview=base.preview;
        if(row){
          row.requiredLogo='toastmastersGlobePng3Color';row.default=false;
          if(row.kind==='built-in'||!row.kind){
            row.name=base.name;
            row.summary=base.summary;
          }
        }
        continue;
      }
      d.agendaTemplateLibrary.push({...base,kind:'built-in',createdAt:'2026-11-04'});
    }
    return d;
  }
  function activeStyle(){
    try{
      const select=document.getElementById('agendaVisualStyle');
      const s=select?.value||'auto';
      const record=communityAgendaCurrentRecord();
      if(!record)return '';
      return s==='auto'?agendaVisualStyle(record):s;
    }catch(_){return 'btc';}
  }
  function renderLibrary(){
    const container=document.getElementById('agendaTemplateLibraryV371');
    if(!container)return;
    const d=store();if(!d)return;
    const items=document.getElementById('agendaTemplateCardsV371');
    const selected=activeStyle();
    if(items){
      items.innerHTML=d.agendaTemplateLibrary.filter(x=>validStyleIds.has(x.id)).sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'en',{sensitivity:'base'})).map(x=>`
        <button type="button" class="v371-template-card ${x.id===selected?'selected':''}" data-style-id="${e(x.id)}" onclick="chooseAgendaLibraryTemplateV371(this.dataset.styleId)" aria-pressed="${x.id===selected}">
          <div class="v371-template-photo">${typeof window.agendaV409LivePreview==='function'?window.agendaV409LivePreview(x.id):`<div class="v409-preview-empty">Agenda preview</div>`}</div>
          <div class="v371-template-body"><strong>${e(x.name)}</strong><small>${e(x.category||'Agenda design')}</small></div>
        </button>`).join('');
    }
    const count=document.getElementById('agendaTemplateReferenceCountV371');
    if(count)count.textContent=String(d.agendaTemplateReferences.length);
    const refs=document.getElementById('agendaTemplateReferenceListV371');
    if(refs){
      refs.innerHTML=d.agendaTemplateReferences.length?d.agendaTemplateReferences.map(ref=>`
        <div class="v371-reference-row"><img src="${ref.preview}" alt="${e(ref.name)} reference"><div><strong>${e(ref.name)}</strong><small>${e(ref.club||'Reference image')} · ${e(ref.savedAt?.slice(0,10)||'')}</small></div><button type="button" class="btn ghost compact" title="Remove reference" aria-label="Remove ${e(ref.name)}" onclick="removeAgendaTemplateReferenceV371('${encodeURIComponent(ref.id)}')">Remove</button></div>`).join(''):'<div class="v371-reference-empty">No extra image references saved yet.</div>';
    }
  }
  function addGalleryUI(){
    const toolbar=document.querySelector('#communityPanelAgenda .agenda-a4-toolbar');
    if(!toolbar||document.getElementById('agendaTemplateLibraryV371'))return;
    const gallery=document.createElement('details');gallery.className='v371-library no-print';gallery.id='agendaTemplateLibraryV371';gallery.open=true;
    gallery.innerHTML=`<summary><span><strong>Agenda template library</strong><small>Live agenda designs · choose a layout for this meeting</small></span><span class="v371-library-chevron">⌄</span></summary>
      <div class="v371-library-body"><div class="v371-library-grid" id="agendaTemplateCardsV371"></div>
      <div class="v371-library-references"><div class="v371-reference-heading"><strong>Saved inspiration references</strong><small><span id="agendaTemplateReferenceCountV371">0</span> images in the central database · included in Full JSON backup</small></div>
      <div class="v371-reference-list" id="agendaTemplateReferenceListV371"></div>
      <div class="v371-reference-form"><div class="field"><label for="agendaTemplateReferenceNameV371">Reference title</label><input id="agendaTemplateReferenceNameV371" type="text" placeholder="e.g. 2026 club agenda" maxlength="90"></div>
      <div class="field"><label for="agendaTemplateReferenceFileV371">Agenda screenshot</label><input id="agendaTemplateReferenceFileV371" type="file" accept="image/png,image/jpeg,image/webp"></div>
      <button class="btn primary compact" type="button" id="agendaTemplateReferenceSaveV371" onclick="saveAgendaTemplateReferenceV371()">Save reference</button></div>
      <p class="v371-reference-help">For an additional example image, save it here. This keeps the visual reference separate from live meeting records and does not import historical names, phone numbers or dates as current data.</p>
      </div></div>`;
    toolbar.insertAdjacentElement('afterend',gallery);
    renderLibrary();
  }
  window.refreshAgendaTemplateLibraryV371=renderLibrary;
  window.chooseAgendaLibraryTemplateV371=function(key){
    if(!validStyleIds.has(key))return;
    try{
      setAgendaVisualStyle(key);
      // Selecting a template also generates/refreshes the full A4 preview.
      if(typeof communityAgendaCurrentRecord==='function'&&communityAgendaCurrentRecord()){
        generateCommunityAgenda();
      }
    }catch(err){console.warn('Agenda template selection',err)}
    renderLibrary();
  };
  async function processImage(file){
    if(!file?.type?.startsWith('image/'))throw new Error('Choose a JPG, PNG or WebP screenshot.');
    if(file.size>15*1024*1024)throw new Error('Image too large. Maximum 15 MB.');
    const data=await new Promise((res,rej)=>{const reader=new FileReader();reader.onload=()=>res(String(reader.result||''));reader.onerror=()=>rej(new Error('Could not read image'));reader.readAsDataURL(file)});
    return await new Promise((res,rej)=>{
      const img=new Image();img.onload=()=>{
        try{
          const scale=Math.min(1,1000/img.naturalWidth,1500/img.naturalHeight);
          const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
          const ctx=canvas.getContext('2d');ctx.fillStyle='#FFFFFF';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
          res(canvas.toDataURL('image/jpeg',0.78));
        }catch(err){rej(err)}
      };img.onerror=()=>rej(new Error('Could not decode image'));img.src=data;
    });
  }
  window.saveAgendaTemplateReferenceV371=async function(){
    const file=document.getElementById('agendaTemplateReferenceFileV371')?.files?.[0];
    const input=document.getElementById('agendaTemplateReferenceNameV371');
    const btn=document.getElementById('agendaTemplateReferenceSaveV371');
    if(!file){try{showDataSafetyNotice('Choose an agenda screenshot to save.','warn')}catch(_){}return;}
    if(btn){btn.disabled=true;btn.textContent='Saving…';}
    try{
      const preview=await processImage(file);const d=store();if(!d)return;
      if(d.agendaTemplateReferences.length>=30)throw new Error('The reference library is full (30 images). Remove an older reference first.');
      const label=String(input?.value||file.name.replace(/\.[^.]+$/,'')).trim().slice(0,90)||'Agenda reference';
      const meeting=typeof communityAgendaCurrentRecord==='function'?communityAgendaCurrentRecord():null;
      const id=typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():'ref-'+Date.now();
      d.agendaTemplateReferences.push({id,name:label,sourceFilename:file.name,mime:'image/jpeg',preview,club:meeting?.clubName||'',linkedDesign:activeStyle(),savedAt:new Date().toISOString()});
      if(typeof saveData==='function')saveData();
      if(input)input.value='';const select=document.getElementById('agendaTemplateReferenceFileV371');if(select)select.value='';
      renderLibrary();
      try{showDataSafetyNotice(`${label} saved to the Agenda reference library.`, 'good')}catch(_){}
    }catch(err){try{showDataSafetyNotice(err.message||'Could not save reference.','bad')}catch(_){};console.warn('Agenda template reference',err)}
    finally{if(btn){btn.disabled=false;btn.textContent='Save reference';}}
  };
  window.removeAgendaTemplateReferenceV371=function(encoded){
    let id='';try{id=decodeURIComponent(encoded)}catch(_){id=encoded}
    const d=store();if(!d)return;
    const entry=d.agendaTemplateReferences.find(x=>x.id===id);if(!entry)return;
    if(!confirm(`Remove “${entry.name}” from your saved agenda references?`))return;
    d.agendaTemplateReferences=d.agendaTemplateReferences.filter(x=>x.id!==id);
    if(typeof saveData==='function')saveData();
    renderLibrary();
  };
  const oldSet=window.setAgendaVisualStyle;
  if(typeof oldSet==='function')window.setAgendaVisualStyle=function(value){const ret=oldSet(value);renderLibrary();return ret};
  function init(afterDurableLoad=false){
    if(typeof db==='undefined'||!db?.database)return;
    store();addGalleryUI();renderLibrary();
    if(afterDurableLoad && !db.database.meta?.agendaTemplateLibraryRegisteredV371){
      db.database.meta=db.database.meta||{};
      db.database.meta.agendaTemplateLibraryRegisteredV371=true;
      db.database.meta.agendaTemplateLibraryRegisteredAt='2026-11-04';
      try{persistLocalState({allowRecoveryOverwrite:true});}catch(err){console.warn('Agenda library save postponed',err)}
    }
    initialized=true;
  }
  document.addEventListener('DOMContentLoaded',()=>setTimeout(()=>init(false),0),{once:true});
  setTimeout(()=>init(false),0);
  try{Promise.resolve(DURABLE_INIT_PROMISE).then(()=>setTimeout(()=>init(true),10)).catch(()=>{});}catch(_){}
  const observer=new MutationObserver(()=>{if(!document.getElementById('agendaTemplateLibraryV371'))addGalleryUI()});
  document.addEventListener('DOMContentLoaded',()=>{const root=document.getElementById('communityPanelAgenda');if(root)observer.observe(root,{childList:true,subtree:false})},{once:true});
})();

/* ===== script v374-agenda-club-aware-preference-ui ===== */
(function(){
  function updateAutoOption(){
    const select=document.getElementById('agendaVisualStyle');
    const option=select?.querySelector('option[value="auto"]');
    if(!option)return;
    let current=null;
    try{current=communityAgendaCurrentRecord()}catch(_){ }
    if(!current){option.textContent='Auto · match club';return;}
    const matching=agendaClubStyleMatchV374(current);
    const effective=agendaVisualStyleAuto(current);
    const labels={stc:'Maroon Masthead · Blue Programme',stcFlipped:'Deep Blue Masthead · Maroon Programme',bsc:'Peach Editorial · Meeting Timeline',btc:'Blue Structured · Session Table',baliTnc:'Navy & Gold · Workshop Sheet',bintulu:'Maroon Minimal · Officer Column',btcClassic:'Monochrome Classic · Time Grid',ubudClassic:'Teal Heritage · Classic Timetable',mbtc2026:'Charcoal & Teal · Word Sidebar',mbtc2025:'Burgundy Anniversary · Navy Programme',makassarGrid:'Pale Blue · Detailed Programme Grid'};
    option.textContent=`Auto · ${matching?'Club style':'Varied style'}: ${labels[effective]||effective}`;
  }
  const originalRender=window.renderCommunityAgendaRecord;
  if(typeof originalRender==='function'){
    window.renderCommunityAgendaRecord=function(){
      const result=originalRender.apply(this,arguments);
      updateAutoOption();
      if(typeof window.refreshAgendaTemplateLibraryV371==='function')window.refreshAgendaTemplateLibraryV371();
      return result;
    };
  }
  document.addEventListener('DOMContentLoaded',()=>setTimeout(updateAutoOption,0),{once:true});
  setTimeout(updateAutoOption,0);
})();

/* ===== script v375-png-first-agenda-library-migration ===== */
(function(){
  function setPreferred(){
    if(typeof db==='undefined'||!db?.database)return;
    let changed=false;
    const library=db.database.agendaTemplateLibrary||[];
    library.forEach(item=>{if(item&&item.requiredLogo!=='toastmastersGlobePng3Color'){item.requiredLogo='toastmastersGlobePng3Color';changed=true;}});
    db.database.meta=db.database.meta||{};
    if(!db.database.meta.agendaPngPrimaryV375){
      db.database.meta.agendaPngPrimaryV375={source:'official transparent PNG globe',logoId:'toastmastersGlobePng3Color'};
      changed=true;
    }
    if(changed)try{persistLocalState({allowRecoveryOverwrite:true})}catch(e){console.warn('PNG preference persistence deferred',e)}
  }
  document.addEventListener('DOMContentLoaded',()=>setTimeout(setPreferred,0),{once:true});
  setTimeout(setPreferred,60);
  try{Promise.resolve(DURABLE_INIT_PROMISE).then(()=>setTimeout(setPreferred,200)).catch(()=>{})}catch(_){}
})();

/* ===== script agenda-v406-acting-roles ===== */
function agendaSyncActingRolesV406(){
  for(const [checkbox,wrapper,inputId] of [
    ['agendaActingPresidentEnabled','agendaEditActingPresidentWrap','agendaEditActingPresident'],
    ['agendaActingSaaEnabled','agendaEditActingSaaWrap','agendaEditActingSaa']]){
    const c=document.getElementById(checkbox),w=document.getElementById(wrapper),input=document.getElementById(inputId);
    if(!c||!w||!input)continue;
    w.hidden=!c.checked;
    input.disabled=!c.checked;
  }
}

/* ===== script v489-agenda-step2-js ===== */
(function(){
 window.v489Tidy=function(){const panel=document.getElementById('communityPanelAgenda');if(!panel)return;
  /* 1. hide the duplicate card-style role editor (inputs remain for saving) */
  const groups=panel.querySelector('.agenda-role-groups-v406');const det=groups&&groups.closest('details');if(det)det.classList.add('v489-hidden');
  panel.querySelectorAll('.agenda-word-refresh').forEach(b=>b.style.setProperty('display','none','important'));
  /* 2. meeting setup: order cards on top, then one compact row: template · venue · table topics · break, with the TM/DTM toggle under it */
  const grid=panel.querySelector('.agenda-secondary-grid-v308'),plan=panel.querySelector('.agenda-planning-grid-v402');
  if(grid&&plan&&!grid.classList.contains('v489-setup-row')){grid.classList.add('v489-setup-row');
   ['.agenda-topics-count-v402','.agenda-break-duration-v405'].forEach(sel=>{const f=plan.querySelector(sel);if(f)grid.appendChild(f);});plan.classList.add('v489-flow-only');
   const tog=panel.querySelector('.agenda-prefix-toggle');if(tog)grid.appendChild(tog);
   const hint=document.getElementById('agendaFlowDurationHint');if(hint)grid.parentNode.insertBefore(hint,grid.nextSibling);
   const tl=panel.querySelector('.agenda-topics-count-v402 label');if(tl)tl.textContent='Table Topics speakers';const bl=panel.querySelector('.agenda-break-duration-v405 label');if(bl)bl.textContent='Break (min)';}
 };
 setTimeout(()=>{try{window.v489Tidy();}catch(e){}},1800);
})();

/* ===== script v515-lazy-agenda-tools ===== */
/* v515: speed. Every agenda save used to redraw the meeting slides (x6), the TTM tool (x3) and the timer even while they
   were hidden. Now a hidden tool only remembers that it needs a redraw, and draws once when it becomes visible
   (tab opened, section expanded). Visible tools still redraw immediately. */
(function(){
 const LAZY=[['renderAgendaPresentationPrototype','agendaSlideOutline'],['renderAgendaTableTopicsTool','agendaTableTopicsGrid'],['renderAgendaMeetingTools','communityPanelMeetingTools'],['renderPosterGenerator','clubPosterPreview']];
 /* lookups repeated dozens of times inside one save: cache them until the current task ends (copies are returned) */
 ['agendaClubDefaults','agendaCurrentOfficers'].forEach(n=>{const f=window[n];if(typeof f!=='function'||f.v515)return;let cache=null;
  const w=function(){let k;try{k=JSON.stringify(Array.from(arguments).map(a=>a&&typeof a==='object'?(a.number||a.id||a.clubNumber||JSON.stringify(a).slice(0,200)):a));}catch(_){return f.apply(this,arguments);}
   if(!cache){cache=new Map();setTimeout(()=>{cache=null;},0);}if(cache.has(k)){const v=cache.get(k);try{return v&&typeof v==='object'?structuredClone(v):v;}catch(_){return f.apply(this,arguments);}}
   const r=f.apply(this,arguments);try{cache.set(k,r&&typeof r==='object'?structuredClone(r):r);}catch(_){}return r;};w.v515=true;window[n]=w;});
 const pending={},orig={};
 const visible=id=>{const e=document.getElementById(id==='agendaSlideOutline'?'communityPanelSlides':id);return !!(e&&e.offsetParent!==null&&e.getClientRects().length);};
 LAZY.forEach(([n,id])=>{const f=window[n];if(typeof f!=='function'||f.v515)return;orig[n]=f;
  const w=function(){if(!visible(id)){pending[n]={self:this,args:arguments};return;}delete pending[n];return f.apply(this,arguments);};w.v515=true;window[n]=w;});
 let t=null;function flush(){t=null;LAZY.forEach(([n,id])=>{const p=pending[n];if(p&&visible(id)){delete pending[n];try{orig[n].apply(p.self,p.args);}catch(e){console.warn('v515',n,e);}}});}
 const soon=()=>{if(!t)t=setTimeout(flush,30);};
 const sp=window.showCommunityPanel;if(typeof sp==='function'){window.showCommunityPanel=function(){const r=sp.apply(this,arguments);soon();setTimeout(flush,250);return r;};}
 document.addEventListener('toggle',soon,true);document.addEventListener('click',()=>{if(Object.keys(pending).length)soon();},true);
 window.flushLazyAgendaToolsV515=()=>{LAZY.forEach(([n])=>{const p=pending[n];if(p){delete pending[n];try{orig[n].apply(p.self,p.args);}catch(e){}}});};
})();

/* ===== script v524-stc-agenda ===== */
/* v524: STC agenda restyled on the club's real agenda. Exco contacts (WhatsApp / Instagram / email) are kept per club in
   db.database.excoContactsV524[clubNumber] and matched to the current officers by name; missing details are simply hidden. */
(function(){
 const STORE=()=>{db.database=db.database||{};return db.database.excoContactsV524=db.database.excoContactsV524||{};};
 const nk=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/['’`]/g,'').replace(/,\s*(dtm|tm)\b.*$/,'').replace(/[^a-z\s]/g,' ').replace(/\s+/g,' ').trim();
 /* seed: the club's own published agendas (July 2026 term 2026-2027, earlier officers from May 2026) */
 /* seed of the club's published officers and contacts removed for the public repository; it lives in the app */
 /* v604: fill the new officers' emails into saved contact lists once, without overwriting anything typed by hand */
 (function patchV604(){try{const c=STORE()['00692744'];if(!c||c.v604Patched)return;c.people=c.people||{};
  [/* two officer emails removed for the public repository */].forEach(([k,email])=>{const p=c.people[k]=c.people[k]||{};if(!p.email)p.email=email;});
  c.v604Patched=true;}catch(_){}})();
 function clubContacts(num){const S=STORE();return S[normalized(num)]||S[num]||null;}
 /* v604: officers reshuffled mid-term may not be in the contact list yet; fall back to the email on the TI officer list */
 function tiEmail(num,name){try{const k=nk(name);if(!k)return '';const o=(db.officerRecords||[]).find(x=>normalized(x.clubNumber)===normalized(num)&&nk(x.name)===k&&/@/.test(String(x.contact||'')));return o?String(o.contact).trim():'';}catch(_){return '';}}
 function personContacts(num,name){const c=clubContacts(num);if(!c||!c.people)return null;const k=nk(name);if(!k)return null;if(c.people[k])return c.people[k];
  const t=k.split(' ');let best=null,score=0;Object.entries(c.people).forEach(([pk,v])=>{const pt=pk.split(' ');const common=pt.filter(x=>t.includes(x)).length;const need=Math.min(2,pt.length,t.length);if(common>=need&&common>score){score=common;best=v;}});return best;}
 window.agendaExcoContactsV524=personContacts;window.agendaClubContactsV524=clubContacts;

 const ORD=d=>{const n=+d,s=(n%100>=11&&n%100<=13)?'th':({1:'st',2:'nd',3:'rd'}[n%10]||'th');return s;};
 const SVG={
  cal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="5" width="15" height="14" rx="1.5"/><path d="M3 9h15M7 3v4M14 3v4"/><circle cx="17.5" cy="17.5" r="4.2" fill="var(--md)"/><path d="M17.5 15.6v2l1.3 1"/></svg>',
  pin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 21s-6.5-6.2-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21z"/><circle cx="12" cy="9.8" r="2.3"/></svg>',
  cam:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2.5" y="6.5" width="13" height="11" rx="1.5"/><path d="M15.5 10.5l6-3.5v10l-6-3.5"/></svg>',
  instagram:'<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1" fill="#fff" stroke="none"/></svg>',
  tiktok:'<svg viewBox="0 0 24 24" fill="#fff"><path d="M14.5 3h3c.3 2.2 1.7 3.6 3.8 3.8v3.1c-1.4 0-2.7-.4-3.8-1.1v6.6a5.6 5.6 0 1 1-5.6-5.6c.3 0 .6 0 .9.1v3.2a2.5 2.5 0 1 0 1.7 2.3V3z"/></svg>',
  youtube:'<svg viewBox="0 0 24 24"><rect x="1.5" y="5" width="21" height="14" rx="4" fill="#fff"/><path d="M10 9v6l5.2-3z" fill="var(--m)"/></svg>',
  facebook:'<svg viewBox="0 0 24 24" fill="#fff"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H8v3h2.5V21z"/></svg>'};
 function tz(rec,club,profile){const a=(agendaPrintValue(rec.timezone)||clubTimezoneInfo(club||{},profile||{}).alias||'').toUpperCase();return a==='WIB'?'GMT+7':a==='WITA'?'GMT+8':a==='WIT'?'GMT+9':a;}
 function time12(t){const n=parseClockMinutes(String(t||''));if(n===null)return agendaPrintValue(t)||'';let h=Math.floor(n/60),m=n%60;const ap=h>=12?'PM':'AM';h=h%12||12;return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}&nbsp;${ap}`;}
 function scheduleSentence(s){s=agendaPrintZoneFreeV417(agendaPrintValue(s||''));if(!s)return '';const core=s.split(/\s*·\s*/)[0];
  const m=core.match(/^((?:\d(?:st|nd|rd|th)\s*(?:&|and|,)\s*)*\d(?:st|nd|rd|th))\s+([A-Za-z]+day)$/i);
  if(m)return `Our Regular Meeting is on the ${esc(m[1].replace(/\s*&\s*/g,' and ')).replace(/(\d)(st|nd|rd|th)/gi,'$1<sup>$2</sup>')} ${esc(m[2])} of the month.`;
  const w=core.match(/^(?:every\s+)?([A-Za-z]+day)$/i);if(w)return `Our Regular Meeting is every ${esc(w[1])}.`;
  return `Regular meeting: ${esc(s)}`;}
 function title(s){return /[A-Z]/.test(s)?s:String(s).replace(/\b[a-z]/g,c=>c.toUpperCase());}
 function stcName(v,rec){let raw=agendaPrintValue(v);if(!raw)return '';const sp=agendaSplitCredentialV606(raw),pre=sp.credential;raw=agendaBareNameV606(raw);/* v606: typed TM / DTM (front or back) only counts as evidence; the toggle decides what shows */
  let hit=null;try{hit=resolveMemberIdentity(raw,rec.clubNumber||'');}catch(_){}
  if(!hit){let ext='',ext_c=pre;try{ext=agendaMeetingPersonName(raw,rec)||'';}catch(_){}ext=String(ext||raw).replace(/^(DTM|TM)\s+/,(m0,c)=>{ext_c=c;return '';});return agendaAddCredentialV606(title(ext),ext_c&&(ext_c==='DTM'||rec.useTmPrefix)?ext_c:'');}
  const dtm=pre==='DTM'||memberIsDTM(hit.member);const cred=dtm?'DTM':(rec.useTmPrefix?'TM':'');return `${title(String(hit.canonicalName||raw).replace(/[\s\-–]+$/,''))}${cred?`, ${cred}`:''}`;}
 window.agendaStcNameV524=stcName;
 /* v525: programme rows use the member's everyday name (nickname), full official names stay in the exco list */
 function stcShort(v,rec){const raw=agendaPrintValue(v);if(!raw)return '';let s='';try{s=agendaMeetingPersonName(raw,Object.assign({},rec,{useTmPrefix:false}))||'';}catch(_){}if(!s)return stcName(v,rec);
  const pre=agendaSplitCredentialV606(raw).credential;let hit=null;try{hit=resolveMemberIdentity(raw,rec.clubNumber||'');}catch(_){}const fz=!hit&&window.agendaFuzzyMemberV525?window.agendaFuzzyMemberV525(agendaCleanInformalName(raw),rec.clubNumber||''):null;const mem=hit?hit.member:fz;
  const dtm=pre==='DTM'||(mem&&memberIsDTM(mem));const cred=dtm?'DTM':(rec.useTmPrefix&&(mem||pre)?'TM':'');s=s.replace(/^(DTM|TM)\s+/,'');return agendaAddCredentialV606(title(s),cred);}

 function body(record){
  const r=agendaMeetingRenderRoles(record),cfg=agendaTemplateConfig(record),speakers=agendaTemplateSpeakers(record,cfg.speakerSlots);
  const pn=v=>stcShort(v,record);
  let cursor=agendaStartMinutes(record),out='',secN=0,blk=null,alt=false,rows=0,heads=0,blocks=0;
  const at=m=>agendaStcAt(m);
  const flush=()=>{if(blk&&blk.rows.length){out+=`<div class="stc2-block k-${blk.kind}${blk.alt?' alt':''}">${blk.rows.join('')}</div>`;blocks++;}blk=null;};
  const open=(kind='')=>{flush();blk={kind,alt:kind?false:alt,rows:[]};if(!kind)alt=!alt;};
  const line=(t,a,p='')=>{if(!blk)open();blk.rows.push(`<div class="stc2-r"><div class="t">${esc(t||'')}</div><div class="a">${a}</div><div class="p">${p}</div></div>`);rows++;};
  const sec=label=>{flush();secN++;heads++;alt=false;out+=`<div class="stc2-sec">${String(secN).padStart(2,'0')} | ${esc(label.toUpperCase())}</div>`;};
  const B=s=>`<strong>${esc(s)}</strong>`,E=s=>esc(s);
  const P=v=>esc(pn(v));
  /* opening */
  open();
  const reg=r.registration||r.saa;
  if(pn(reg))line(at(cursor-12),B('Welcome & Registration'),P(reg));
  line(at(cursor),B('Toastmaster of the Meeting (ToM):'),P(r.tom||r.saa));line('',E('Opening Remarks & Introduce the Theme'));line('',E('Introduces Members & Guests'));cursor+=5;
  if(pn(r.president)||cfg.installation){open();
   if(pn(r.president)){line(at(cursor),B(record.roles?.actingPresident?'Acting Club President':'Club President'),P(r.president));line('',E('Opens the Meeting'));cursor+=4;}
   if(cfg.installation){line(at(cursor),B('Club Executive Committee Installation'),P(r.president));cursor+=10;}}
  const team=[['General Evaluator',r.ge],['Timer',r.timer],['Ah-Counter',r.ahCounter],['Grammarian',r.grammarian],['Ballot Counter',r.ballotCounter],['Table Topics Evaluator',agendaHasTteV407(record)?r.tableTopicsEvaluator:'']].filter(([,v])=>pn(v));
  if(team.length){open();line(at(cursor),B('Introduces Role Takers'),P(r.tom||r.ge));team.forEach(([l,v])=>line('',E(l),P(v)));cursor+=4;}
  if(cfg.education&&record.education){const e=record.education;sec('Education Session');open();
   line(at(cursor),B(agendaPrintValue(e.title)||'Education Session'),P(e.speaker));
   if(agendaPrintValue(e.time)||agendaPrintValue(e.club))line('',agendaPrintValue(e.time)?E(`Length: ${agendaTimeRangeDisplayV415(agendaPrintValue(e.time)).replace(/\bmins\b/i,'minutes')}`):'',E(agendaPrintValue(e.club)||''));
   cursor+=Math.max(10,agendaUpperTimeMinutes(e.time,15));}
  const prepared=()=>{sec(cfg.marathon?'Speech Marathon':'Prepared Speech Session');
   if(!speakers.length){open();line(at(cursor),B('Prepared Speech Session'));line('',E('Speaker lineup to be confirmed'));cursor+=15;return;}
   speakers.forEach((sp,i)=>{open();
    const path=agendaPrintValue(pathwayDisplayName(sp.pathway)).replace(/\s*\([A-Z]{2,4}\)\s*$/,'');const lvl=[agendaPrintValue(sp.projectNum),agendaPrintValue(sp.projectName)].filter(Boolean).join(' - ');
    const len=agendaTimeRangeDisplayV415(agendaPrintValue(sp.time)||'5 - 7 mins').replace(/\bmins\b/i,'minutes');const ttl=agendaPrintValue(sp.title);
    line(i===0?at(cursor):'',B(`${i+1}. ${pn(sp.name)||'Speaker to be confirmed'}`),pn(sp.evaluator)?'Evaluator:':'');
    line('',E(`Path: ${path||'TBA'}`),P(sp.evaluator));
    line('',E(`Level/Project: ${lvl||'TBA'}`));
    line('',`Title: ${ttl?`“${E(ttl)}”`:'TBA'}`);
    line('',E(`Length: ${len}`));
    cursor+=agendaUpperTimeMinutes(sp.time,7)+2;});
   if(pn(r.timer)){open();line('-',E('Timer’s Report for Prepared Speakers'),P(r.timer));cursor+=agendaTimerReportMinutes(record);}};
  let lastStage='';
  const stages=agendaMeetingFlowStages(record);let stIdx=-1;
  const evals=()=>{sec(stages[stIdx+1]==='ge'?'Evaluation Session':'Speech Evaluation Session');open();
   if(speakers.length)speakers.forEach((sp,i)=>{line(i===0?at(cursor):'',E(`• Evaluator ${i+1}`),P(sp.evaluator));cursor+=AGENDA_EVALUATION_SLOT_MINUTES;});
   else{line(at(cursor),E('Evaluation lineup follows confirmed speakers'));}
   cursor=Math.ceil(cursor);if(pn(r.timer)){line('',E('• Timer’s Report for Evaluators'),P(r.timer));cursor+=agendaTimerReportMinutes(record);}};
  const br=()=>{open('break');line(at(cursor),B('Photo Session & Break'),P(r.saa));cursor+=agendaBreakMinutes(record);};
  const topics=()=>{if(cfg.marathon)return;sec('Table Topics Session');open();line(at(cursor),B('Table Topics Session'),P(r.ttm));cursor+=agendaTableTopicsMinutes(record);
   if(pn(r.timer)){line('-',E('Timer’s Report for Table Topics'),P(r.timer));cursor+=agendaTimerReportMinutes(record);}};
  const ge=()=>{if(lastStage!=='speechEval'){sec('General Evaluation Session');open();}let first=lastStage!=='speechEval';const T=()=>{const t=first?at(cursor):'';first=false;return t;};
   if(agendaHasTteV407(record)){line(T(),E('• Table Topic Evaluation'),P(r.tableTopicsEvaluator));cursor+=5;}
   if(agendaGeRoleReportMinutes(record,'grammarian')){line(T(),E('• Grammarian Report'),P(r.grammarian));cursor+=AGENDA_GRAMMARIAN_REPORT_MINUTES;}
   if(agendaGeRoleReportMinutes(record,'ahCounter')){line(T(),E('• Ah Counter'),P(r.ahCounter));cursor+=AGENDA_AH_COUNTER_REPORT_MINUTES;}
   if(pn(r.timer)){line(T(),E('• Timer’s Report · GE Team'),P(r.timer));cursor+=agendaTimerReportMinutes(record);}
   cursor+=AGENDA_GE_TEAM_BUFFER_MINUTES;line(first?at(cursor):at(cursor),B('General Evaluation'),P(r.ge));cursor+=AGENDA_GE_REPORT_MINUTES;};
  stages.forEach((st,ix)=>{stIdx=ix;if(st==='prepared')prepared();else if(st==='speechEval')evals();else if(st==='break'&&!cfg.marathon)br();else if(st==='topics')topics();else if(st==='ge')ge();lastStage=st;});
  open();
  if(pn(r.ballotCounter)){line(at(cursor),B('Award Session'),P(r.ballotCounter));cursor+=5;}
  line(at(cursor),B(record.roles?.actingPresident?'Acting President':'President'),P(r.president));['Announcements','Comment by Guests','Closing Remarks'].forEach(x=>line('',E(x)));cursor+=4;
  open('adjourn');line(at(cursor),B('Meeting Adjourned'),P(r.president||r.tom));flush();
  return {html:out,rows,heads,blocks};
 }

 window.agendaStcA4HTML=function(record){
  const club=(db.clubs||[]).find(c=>normalized(c.number)===normalized(record.clubNumber));
  const profile=club?publicClubProfile(club):{};
  const ex=record.exco||{},word=record.wordOfDay||{};
  const cc=clubContacts(record.clubNumber)||{};
  const d=new Date(`${record.meetingDate||''}T12:00:00`);const okD=!isNaN(d);
  const weekday=okD?d.toLocaleDateString('en-GB',{weekday:'long'}):'Date';const dd=okD?d.getDate():'';
  const dateLine=okD?`${d.toLocaleDateString('en-GB',{month:'long'})} ${String(dd).padStart(2,'0')}<sup>${ORD(dd)}</sup>, ${d.getFullYear()}`:'To be confirmed';
  const area=String(record.area||club?.area||'').trim();const city=[club?.city].filter(Boolean).join('');
  const meta=[`Club #${esc(agendaClubNumberDisplay(record.clubNumber))}`,area?`Area ${esc(area)}`:'','Division G','District 87',city?`${esc(city)}, Indonesia.`:''].filter(Boolean).join(' | ');
  const sched=scheduleSentence(profile.meetingSchedule);
  const mode=String(record.mode||profile.meetingMode||club?.mode||'').trim();
  const hybrid=/hybrid/i.test(mode),online=/online/i.test(mode)||hybrid;const onsite=!/^online$/i.test(mode);
  const addr=[record.venue||profile.locationTitle||profile.publicLocation,profile.locationAddress].map(v=>agendaPrintValue(v)).filter(Boolean);
  const vlines=agendaVenueLinesV417(record,addr.join(' · '));
  if(vlines.length===1&&profile.locationAddress&&nk(vlines[0])===nk(profile.locationTitle))vlines.push(...String(profile.locationAddress).split(/\s*,\s*(?=[A-Z])/).filter(Boolean));
  const zoom=[cc.zoomId?`Meeting ID: ${cc.zoomId}`:'',cc.zoomPass?`Passcode: ${cc.zoomPass}`:''].filter(Boolean);
  const modeLabel=hybrid?'HYBRID MEETING':online&&!onsite?'ONLINE MEETING':mode?`${mode.toUpperCase()} MEETING`.replace(/MEETING MEETING/,'MEETING'):'CLUB MEETING';
  const roles=[['PRESIDENT',ex.president],['VP of EDUCATION',ex.vpEducation],['VP of MEMBERSHIP',ex.vpMembership],['VP of PUBLIC RELATIONS',ex.vpPr],['SECRETARY',ex.secretary],['TREASURER',ex.treasurer],['SERGEANT AT ARMS',ex.saa],['IMMEDIATE PAST PRESIDENT',ex.immediatePastPresident]].filter(([,n])=>agendaPrintValue(n));
  let xl=0;const excoHtml=roles.map(([role,n])=>{const c=personContacts(record.clubNumber,n)||{};const extra=[c.wa?`WA ${c.wa}`:'',c.ig?`IG ${c.ig.startsWith('@')?c.ig:'@'+c.ig}`:'',c.email||tiEmail(record.clubNumber,n)].filter(Boolean);xl+=2+extra.length;
   return `<div><i>${esc(role)}</i><b>${esc(stcName(n,record))}</b>${extra.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`;}).join('');
  const xfs=Math.max(5.6,Math.min(7.6,330/Math.max(1,xl+roles.length*1.6)));
  const b=body(record);
  const theme=agendaThemePartsV424(agendaPrintValue(record.theme));const ttl=theme.title||'Meeting Agenda';
  const tfs=ttl.length>34?17:ttl.length>22?19.5:22;
  const wodH=agendaPrintValue(word.word)?(agendaPrintValue(word.example)?24:17):0;
  const avail=297-26-10-7-(tfs*.3528*1.05*(ttl.length>22?2:1)+3.5)-(theme.hasSubtitle?5:0)-(wodH?wodH+4.5:0)-6;
  const units=b.rows+b.heads*1.25+b.blocks*.55+1.2;
  const fs=Math.max(5.6,Math.min(7.8,avail/(units*1.32*.3528)));
  const BR=((db.ui||{}).clubBrandV498||{}),bb=(club&&BR[club.id])||{};
  const logo=bb.logo||(/^surabaya toastmasters/i.test(record.clubName||'')?(window.STC_LOGO_V501||''):'');
  const net=(cc.networks&&cc.networks.length?cc.networks:['instagram']).filter(k=>SVG[k]);
  const social=agendaPrintValue(cc.social||profile.instagram||'');
  const wodP=agendaPrintValue(word.pronunciation),wodD=agendaPrintValue(word.definition),wodX=agendaPrintValue(word.example);
  const flipped='';
  return `<article class="agenda-a4-page stc-agenda-page stc2-page" data-a4-template="stc" style="--stc2-fs:${fs.toFixed(2)}pt;--stc2-xfs:${xfs.toFixed(2)}pt;--stc2-tfs:${tfs}pt">
  <div class="stc2-sheet">
   <header class="stc-masthead stc2-head">
    <div class="stc2-globe stc-logo"><img src="${agendaToastmastersLogoUrl()}" onerror="if(!this.dataset.f){this.dataset.f='1';this.src=window.AGENDA_OFFICIAL_GLOBE_SVG_V372;}" alt="Official Toastmasters globe logo"></div>
    <div class="stc-masthead-center stc2-head-copy"><strong>${esc(record.clubName||'Toastmasters Club')}</strong><span>${meta}</span>${sched?`<span>${sched}</span>`:''}</div>
    <div class="stc2-club-logo">${logo?`<img class="${bb.logo&&bb.tint?'tint':''}" src="${logo}" alt="Club logo">`:`<b>${esc((record.clubName||'').replace(/\s*Toastmasters\s*Club$/i,''))}<br>Toastmasters</b>`}</div>
   </header>
   <div class="stc2-body">
    <aside class="stc2-side">
     <div class="stc2-date">${SVG.cal}<strong>${esc(weekday)},<br>${dateLine}</strong><em>${time12(record.startTime)}${tz(record,club,profile)?` (${esc(tz(record,club,profile))})`:''}</em></div>
     <div class="stc2-mode">${esc(modeLabel)}</div>
     <div class="stc2-venue">
      ${onsite?`<div>${SVG.pin}<div><b>ON-SITE Location</b>${(vlines.length?vlines:['Venue to be confirmed']).map(v=>`<span>${esc(v)}</span>`).join('')}</div></div>`:''}
      ${online?`<div>${SVG.cam}<div><b>ONLINE via Zoom</b>${zoom.length?zoom.map(v=>`<span>${esc(v)}</span>`).join(''):'<span>Link shared on registration</span>'}</div></div>`:''}
     </div>
     ${agendaSupportSidebarV407(record)}
     ${roles.length?`<div class="stc2-exco-head"><b>EXECUTIVE COMMITTEES</b><span>TERM ${esc(agendaTermLabel(record).replace(/\s*-\s*/,'-'))}</span></div><div class="stc2-exco">${excoHtml}</div>`:''}
    </aside>
    <main class="stc2-main stc-main">
     <div class="stc2-theme">${esc(ttl)}${theme.hasSubtitle?`<small>${esc(theme.subtitle)}</small>`:''}</div>
     ${agendaPrintValue(word.word)?`<div class="stc2-wod"><strong>WORD OF<br>THE DAY</strong><div><p><b>${esc(agendaPrintValue(word.word))}</b>${wodP?` ${esc(wodP)}`:''}</p>${wodD?`<p>Meaning: “${esc(wodD)}”</p>`:''}${wodX?`<p>Example: “${esc(wodX)}”</p>`:''}</div></div>`:''}
     <div class="stc2-table"><div class="stc2-r stc2-thead"><div class="t">TIME</div><div class="a">ACTIVITY</div><div class="p">TOASTMASTER IN CHARGE</div></div>${b.html}</div>
    </main>
   </div>
   <footer class="stc2-foot"><strong>FOLLOW US ON SOCIAL MEDIA</strong>${social?`<span>${esc(social)} ${net.map(k=>SVG[k]).join('')}</span>`:''}</footer>
  </div></article>`;
 };
 window.agendaStcFlippedA4HTML=function(record){return window.agendaStcA4HTML(record).replace('data-a4-template="stc"','data-a4-template="stcFlipped"').replace('class="agenda-a4-page stc-agenda-page stc2-page"','class="agenda-a4-page stc-agenda-page stc2-page stc-flipped"');};

 /* ---------- editor: Exco contacts for the STC agendas ---------- */
 function refreshPreview(){try{const rec=communityAgendaCurrentRecord();if(rec&&generatedMeetingsV725.has(rec.id)){const v=$('agendaGeneratedView');if(v)v.innerHTML=agendaA4HTML(rec);}}catch(_){}}
 let tmr=null;
 function renderEditor(){
  const note=document.getElementById('agendaVisualStyleNote');if(!note)return;
  let box=document.getElementById('stc2ContactsV524');
  let rec=null;try{rec=communityAgendaCurrentRecord();}catch(_){}
  const style=rec?agendaVisualStyle(rec):'';
  if(!rec||!['stc','stcFlipped','mbtc2026'].includes(style)){if(box)box.remove();return;}/* v608: Magical-Bali's design shows the officers' WhatsApp numbers too */
  const ex=rec.exco||{};const roles=[['President',ex.president],['VP of Education',ex.vpEducation],['VP of Membership',ex.vpMembership],['VP of Public Relations',ex.vpPr],['Secretary',ex.secretary],['Treasurer',ex.treasurer],['Sergeant at Arms',ex.saa],['Immediate Past President',ex.immediatePastPresident]].filter(([,n])=>agendaPrintValue(n));
  const sig=rec.clubNumber+'|'+roles.map(r=>r[1]).join('|');
  if(box&&box.dataset.sig===sig)return;
  const open=box?box.open:false;if(box)box.remove();
  const cc=clubContacts(rec.clubNumber)||{};
  box=document.createElement('details');box.id='stc2ContactsV524';box.className='stc2-contacts-v524';box.dataset.sig=sig;box.open=open;
  const v=x=>esc(x||'');
  box.innerHTML=`<summary><span>Exco contacts on this agenda</span><small>Blank fields are hidden on the A4</small></summary><div class="body">
   <div class="grid club"><label><small>Social handle (footer)</small><input data-k="social" placeholder="@club_handle" value="${v(cc.social)}"></label><label><small>Zoom meeting ID</small><input data-k="zoomId" placeholder="Optional" value="${v(cc.zoomId)}"></label><label><small>Zoom passcode</small><input data-k="zoomPass" placeholder="Optional" value="${v(cc.zoomPass)}"></label></div>
   ${roles.map(([role,n])=>{const c=personContacts(rec.clubNumber,n)||{};return `<div class="grid" data-person="${esc(nk(n))}"><div class="who"><small>${esc(role)}</small>${esc(n)}</div><input data-f="wa" placeholder="WhatsApp" value="${v(c.wa)}"><input data-f="ig" placeholder="Instagram" value="${v(c.ig)}"><input data-f="email" placeholder="${esc(tiEmail(rec.clubNumber,n)?'TI: '+tiEmail(rec.clubNumber,n):'Email')}" title="Left empty, the agenda uses the email from the TI officer list" value="${v(c.email)}"></div>`;}).join('')}
   <div class="hint">Saved per club and matched to officers by name, so contacts carry over between meetings and terms.</div></div>`;
  box.addEventListener('input',e=>{const i=e.target;if(i.tagName!=='INPUT')return;const S=STORE();const k=normalized(rec.clubNumber);const c=S[k]=S[k]||{people:{}};c.people=c.people||{};
   if(i.dataset.k){c[i.dataset.k]=i.value.trim();}
   else{const row=i.closest('[data-person]');const pk=row.dataset.person;const existing=Object.keys(c.people).find(x=>c.people[x]===personContacts(rec.clubNumber,pk))||pk;const o=c.people[existing]=c.people[existing]||{};o[i.dataset.f]=i.value.trim();}
   clearTimeout(tmr);tmr=setTimeout(()=>{try{saveData();}catch(_){}refreshPreview();},350);});
  note.insertAdjacentElement('afterend',box);
 }
 window.renderStcContactsEditorV524=renderEditor;
 const rd=window.renderCommunityAgendaRecord;if(typeof rd==='function')window.renderCommunityAgendaRecord=function(){const out=rd.apply(this,arguments);try{renderEditor();}catch(_){}return out;};
 const sv=window.setAgendaVisualStyle;if(typeof sv==='function')window.setAgendaVisualStyle=function(){const out=sv.apply(this,arguments);try{renderEditor();}catch(_){}return out;};
 document.addEventListener('DOMContentLoaded',()=>setTimeout(()=>{try{renderEditor();}catch(_){}},800));
})();

/* ===== function decorateAgenda ===== */
function decorateAgenda(){
 clearTimeout(hintTimer);
 hintTimer=setTimeout(()=>{
  if(!cloud()||typeof cloud().speechHistory!=='function'||typeof window.resolveMemberIdentity!=='function')return;
  document.querySelectorAll('.agenda-speaker-edit-row').forEach(async row=>{
   const name=(row.querySelector('.agenda-sp-name')||{}).value||'';
   let hit=null;try{hit=window.resolveMemberIdentity(name,'');}catch(_){}
   const mid=hit&&hit.memberId?String(hit.memberId):'';
   const old=row.querySelector('.hdg-sp-hint');
   if(!mid){if(old)old.remove();return;}
   if(old&&old.dataset.mid===mid&&old.dataset.code===(row.querySelector('.agenda-sp-project-num')||{}).value)return;
   const list=await historyFor(mid);
   const html=hintHTML(list,row);
   const now=row.querySelector('.hdg-sp-hint');if(now)now.remove();
   if(!html)return;
   const note=row.querySelector('.agenda-speaker-profile-note')||row.lastElementChild;
   note.insertAdjacentHTML('afterend',html);
   const el=row.querySelector('.hdg-sp-hint');if(el){el.dataset.mid=mid;el.dataset.code=(row.querySelector('.agenda-sp-project-num')||{}).value||'';}
  });
 },250);
}