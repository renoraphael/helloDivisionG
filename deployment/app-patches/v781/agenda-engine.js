/* Agenda builder engine (v781). One definition of every builder function; no patch wraps another.
   - "steps" (AE.*) are registered by the parts below when agendaEngineStart() runs, and each public function calls them in a fixed order.
   - The WhatsApp parser, the slides deck, meeting-tool data, the poster and the pathway badge art are not part of this file.
   Built into the app by deployment/app-patches/make_v781.py, which also puts back the few pieces of data that this public file leaves out. */
const AE={};

/* ================= public functions ================= */
function renderCommunityAgendaRecord(){
  const result=agendaRecordView.apply(this,arguments);
  AE.topicsAfterRecord?.();AE.autoStyleLabel?.();AE.galleryAfterRecord?.();AE.formatRecord?.();AE.shortAfterRecord?.();
  AE.stcContacts?.();AE.partsAfterRecord?.();window.hdgV725?.refreshBar?.();AE.rolesSoon?.();AE.importerSync?.();
  return result;
}
function renderCommunityAgendaPrototype(){
  const result=agendaWorkspaceView.apply(this,arguments);
  AE.newFromClub?.();AE.importerSync?.();
  return result;
}
function selectCommunityAgendaMeeting(){
  const result=agendaMeetingOpen.apply(this,arguments);
  AE.rolesSoon?.();AE.importerSync?.();
  return result;
}
function agendaClubChanged(){
  const result=agendaClubPicked.apply(this,arguments);
  AE.rolesSoon?.();AE.importerSync?.();
  return result;
}
function addAgendaSpeakerRow(){
  const result=agendaSpeakerRowAdd.apply(this,arguments);
  AE.formatRows?.();AE.rolesSoon?.();
  return result;
}
function removeAgendaSpeakerRow(){
  const result=agendaSpeakerRowRemove.apply(this,arguments);
  AE.formatRows?.();AE.rolesSoon?.();
  return result;
}
function renderAgendaRecordEditor(record){
  agendaEditorFill(record);
  AE.pickerEditor?.();AE.essentials?.();AE.memberEditor?.(record);AE.wordEditor?.(record);AE.badgeEditor?.();AE.wordDetails?.();AE.educationPicker?.();
}
function saveAgendaRecordEditor(){
  const step=(wrapper,save)=>wrapper?()=>wrapper(save):save;
  return step(AE.customEducation,step(AE.durationSave,step(AE.formatSave,()=>agendaEditorSave())))();
}
function generateCommunityAgenda(){
  const result=AE.generateGuard?AE.generateGuard(agendaGenerate):agendaGenerate();
  AE.topicsAfterGenerate?.();
  return result;
}
function setAgendaVisualStyle(value){
  const result=agendaStyleApply.apply(this,arguments);
  AE.galleryStyle?.();AE.stcContacts?.();
  return result;
}
function loadAgendaWhatsAppExample(){
  agendaExampleLoad();
  AE.exampleParse?.();
}
/* the Table Topics tool: not while a question is being typed; drawn when visible (v515's deferral) */
function renderAgendaTableTopicsTool(record){
  if(AE.topicsTyping?.(record))return;
  if(AE.topicsDraw&&!window.deferHiddenV515?.('renderAgendaTableTopicsTool','agendaTableTopicsGrid',AE.topicsDraw,this,arguments))AE.topicsDraw(record);
  AE.topicsNumbers?.(record);AE.topicsLabels?.(record);
}
function v489Tidy(){
  AE.tidyShorten?.();AE.tidyBase?.();AE.tidyFormat?.();AE.tidyDuration?.();AE.tidyParts?.();AE.educationPicker?.();
}

/* ---- speaker rows ---- */
function agendaSpeakerEditorHTML(record){
  const rows=r=>{
    let html=AE.speakerRows(r);
    if(AE.evaluatorNames)html=AE.evaluatorNames(html,r);
    if(AE.evaluatorLinks)html=AE.evaluatorLinks(html,r);
    return html;
  };
  return AE.speakerBadges?AE.speakerBadges(rows,record):rows(record);
}
function updateAgendaProjectSummary(row){
  try{AE.miniSummary?.(row);}catch(_){}
  AE.partButtons?.(row);
}
function agendaSpeakerMemberChanged(input){
  agendaSpeakerLink(input);
  AE.speakerNote?.(input);AE.pathwayRows?.();
}
function agendaPathwayChanged(input){
  if(AE.pathwayCanonical&&input)input.value=canonicalPathwayName(input.value||'');
  agendaPathwayApply(input);
  AE.pickerPathway?.(input);
  if(AE.pathwayRows){try{refreshPathwayInputBadge(input);}catch(_){}AE.pathwayRows();}
}
function agendaStandardProjectChanged(input){
  agendaProjectApply(input);
  AE.pickerProject?.(input);
}
function agendaRefreshMemberDatalist(clubNumber){ AE.memberList?.(clubNumber); }
function projectCatalogEntry(pathway,projectNum,projectName){
  return (AE.partCatalog||AE.clubCatalog||agendaCatalogLookup).apply(this,arguments);
}
function standardizeAgendaProjectFields(projectNum,projectName,time,pathway){
  /* a plain level-elective code ("L3 E") is kept, not turned back into the catalogue's L3E6 */
  const m=String(projectNum||'').trim().match(/^L(?:evel)?\s*([345])\s*E$/i);
  if(!m)return (AE.clubFields||agendaProjectFields).apply(this,arguments);
  const name=String(projectName||'').trim();
  let hit=null;if(name){try{hit=projectCatalogEntry(pathway||'','',name);}catch(_){}}
  if(hit&&!(hit.type==='elective'||/E\d/i.test(hit.code||'')))hit=null;
  return {projectNum:'L'+m[1]+'E',projectName:hit?hit.name:name,time:String(time||'').trim()||(hit&&hit.time&&/\d/.test(hit.time)?hit.time:''),projectType:'elective',projectNote:'',timerReference:hit?.timerReference||''};
}

/* ---- meetings, people, meeting order ---- */
function agendaClubDefaults(club){
  const defaults=agendaClubDefaultValues.apply(this,arguments);
  return AE.shortRoles?AE.shortRoles(defaults,club):defaults;
}
function agendaMeetingPersonName(value,record,opts){
  const out=agendaListedPersonName.apply(this,arguments);
  return AE.nickname?AE.nickname(out,value,record):out;
}
function agendaMeetingFlow(record){
  return AE.usualFlow?.(record)||agendaSavedFlow.apply(this,arguments);
}
function agendaChooseMeetingFlowV448(value){
  const result=agendaFlowChoose.apply(this,arguments);
  AE.flowChosen?.();
  return result;
}
function agendaRefreshMeetingFlowCardsV448(){
  const result=agendaFlowCards.apply(this,arguments);
  AE.flowNote?.();
  return result;
}
function agendaBtcEducationRows(record){
  window.agendaAnnotateEducationV582?.(record);
  return agendaBtcEducationTable.apply(this,arguments);
}

/* ---- the BSC design's "club support" line comes from data, never from code ---- */
function agendaClubRecordFor(record){
  return (db.clubs||[]).find(c=>normalized(c.number)===normalized(record?.clubNumber));
}
function agendaClubSupportName(record){
  return record?.exco?.clubSupport||agendaClubRecordFor(record)?.clubSupport||'';
}
function agendaShowClubSupport(record){
  const input=$('agendaEditClubSupport');if(!input)return;
  input.value=record.exco?.clubSupport||'';
  input.placeholder=agendaClubRecordFor(record)?.clubSupport||'Unassigned';
}
function agendaKeepClubSupport(record){
  const input=$('agendaEditClubSupport');if(!input)return;
  const value=input.value.trim();
  if(value)record.exco={...(record.exco||{}),clubSupport:value};
  else if(record.exco&&'clubSupport' in record.exco)delete record.exco.clubSupport;
}


/* ================= formerly in the main script ================= */

function agendaToastmastersLogoUrl(){
  // PNG is the primary transparent official globe, including print previews.
  // The original SVG remains available strictly as an image-loading fallback.
  return AGENDA_OFFICIAL_GLOBE_PNG_V373 || AGENDA_OFFICIAL_GLOBE_SVG_V372;
}
function agendaCatalogLookup(pathway,projectNum,projectName){
  const canonical=canonicalPathwayName(pathway),code=standardProjectKey(projectNum),nameKey=normalized(projectName||'');
  const choices=pathwayProjectChoices(canonical),pool=choices.length?choices:allKnownPathwayProjects();

  // v301 — human-entered project names are more reliable than shorthand project codes.
  // If a recognizable project name is present, resolve by name first and treat the code
  // only as a fallback. This prevents a mistyped code from overriding an explicit title.
  // Example: Engaging Humor + "L2P3 (Connect with Your Audience)" resolves to the
  // catalog entry for Connect with Your Audience (L2P2), not L2P3.
  if(nameKey){
    // Preserve the neutral L1P4 umbrella when a roster explicitly gives generic P4.
    if(code==='L1P4' && /^evaluation\s*(?:and|&)\s*feedback$/i.test(String(projectName||'').trim())){
      return pathwayProject('L1P4','Evaluation and Feedback','5 - 7 minutes',{
        level:1,
        type:'required',
        min:5,
        max:7,
        timerReference:'speech',
        note:'Evaluation and Feedback is one project with two speeches; L1P4, L1P4a and L1P4b all count as this project.'
      });
    }
    const aliases=projectNameAliases(nameKey);
    const exact=pool.find(p=>aliases.has(normalized(p.name)));
    if(exact)return exact;
    // Without a known Pathway, only auto-resolve a project name if it maps uniquely.
    const global=allKnownPathwayProjects().filter(p=>aliases.has(normalized(p.name)));
    const uniqueNames=[...new Set(global.map(p=>`${standardProjectKey(p.code)}|${normalized(p.name)}`))];
    if(!choices.length && uniqueNames.length===1)return global[0];
  }

  // TI officially treats Evaluation and Feedback as one Level 1 project, while
  // Hello Division G can optionally track its two speeches as L1P4a/L1P4b.
  // Accept a roster's generic L1P4 / 1/P4 without guessing which speech part it is.
  if(code==='L1P4' && !nameKey){
    return pathwayProject('L1P4','Evaluation and Feedback','5 - 7 minutes',{
      level:1,
      type:'required',
      min:5,
      max:7,
      timerReference:'speech',
      note:'Evaluation and Feedback is one project with two speeches; L1P4, L1P4a and L1P4b all count as this project.'
    });
  }

  if(code){
    const exact=pool.find(p=>standardProjectKey(p.code)===code);if(exact)return exact;
    const global=allKnownPathwayProjects().filter(p=>standardProjectKey(p.code)===code),names=[...new Set(global.map(p=>normalized(p.name)))];
    if(names.length===1)return global[0];
  }
  return null;
}
function agendaProjectFields(projectNum,projectName,time,pathway=''){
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
function standardizeAgendaSpeakerRecord(s){
  const source=s||{},pathway=canonicalPathwayName(source.pathway||'');
  const project=standardizeAgendaProjectFields(source.projectNum||'',source.projectName||'',source.time||'',pathway);
  return {...source,pathway,projectNum:project.projectNum,projectName:project.projectName,time:project.time||source.time||'',projectType:project.projectType||source.projectType||'',projectNote:project.projectNote||source.projectNote||'',timerReference:project.timerReference||source.timerReference||''};
}
function agendaPathwayApply(input){
  if(!input)return;normalizeMemberPathwayInput(input);
  const row=input.closest?.('.agenda-speaker-edit-row'),projectInput=row?.querySelector('.agenda-sp-project-num');
  if(projectInput){refreshStandardProjectDatalist(input.value);if(projectInput.value)agendaStandardProjectChanged(projectInput);}
}
function agendaProjectInputFocused(input){const row=input?.closest?.('.agenda-speaker-edit-row');refreshStandardProjectDatalist(row?.querySelector('.agenda-sp-pathway')?.value||'');}
function agendaProjectApply(input){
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
function agendaCleanInformalName(value){
  return agendaBareNameV606(String(value||'').trim())
    .replace(/^\s*(?:DTM|TM)\s+/i,'')
    .replace(/\s*\([^)]{1,20}\)\s*$/,'')
    .replace(/\s+/g,' ')
    .trim();
}
function agendaPreferredInformalName(raw,hit){
  const clean=agendaCleanInformalName(raw);
  const canonical=String(hit?.canonicalName||'').trim();
  const preferred=String(hit?.displayName||'').trim();
  /* v525: a hand-typed informal name ("Koko", "Pak Budi") is kept, but a full official name, even spelled slightly
     differently from the roster ("Kadek Example Koko Putra"), gives way to the member's tagged nickname. */
  const hasNick=preferred && (!canonical || normalized(preferred)!==normalized(canonical));
  const fullish=w=>{const t=String(w||'').split(/\s+/).filter(Boolean);return t.length>=3||(canonical&&t.length>=2&&t.every(x=>normalized(canonical).includes(normalized(x))));};
  if(clean && canonical && normalized(clean)!==normalized(canonical) && !(hasNick && fullish(clean)))return clean;
  if(hasNick)return preferred;
  return clean||preferred||canonical||String(raw||'').trim();
}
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
function agendaClubFromAlias(value){
  const token=normalized(value||'');if(!token)return null;
  return (db.clubs||[]).find(c=>clubIdentityNames(c).some(name=>normalized(name)===token))||null;
}
function agendaRawClubHint(value){
  const m=String(value||'').trim().match(/\(([^()]{2,30})\)\s*$/);
  if(!m)return null;
  return agendaClubFromAlias(m[1]);
}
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
function agendaListedPersonName(value,record,opts={}){
  const typed=agendaPrintValue(value);if(!typed)return '';
  const typedParts=agendaSplitCredentialV606(typed),raw=agendaBareNameV606(typed); // v606: typed TM / DTM never doubles with the toggle
  const hit=resolveMemberIdentity(raw,record?.clubNumber||'');
  const base=agendaPreferredInformalName(raw,hit);
  const member=((db.memberRecords||[]).find(m=>opts.memberKey&&m.key===opts.memberKey)||null)||hit?.member||null;
  const credential=record?.useTmPrefix?`${(memberIsDTM(member)||typedParts.credential==='DTM')?'DTM':'TM'} `:'';
  const clubSuffix=agendaExternalClubSuffix(raw,hit,record,opts);
  return `${credential}${base}${clubSuffix?` (${clubSuffix})`:''}`.trim();
}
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
function communityAgendaISO(year,month,day){
  return `${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
}
function communityAgendaDayLabel(iso){
  if(!iso)return '';
  const d=new Date(`${iso}T12:00:00`);
  if(isNaN(d))return prettyDate(iso);
  const weekday=d.toLocaleDateString('en-US',{weekday:'long'});
  const date=d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
  return `${weekday} · ${date}`;
}
function communityAgendaWeekKey(iso){
  const d=new Date(`${iso}T12:00:00`);
  if(isNaN(d))return iso;
  const mondayOffset=(d.getDay()+6)%7;
  d.setDate(d.getDate()-mondayOffset);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function agendaStore(){
  if(!db.database)ensureCentralDatabase(db);
  if(!Array.isArray(db.database.meetingAgendaRecords))db.database.meetingAgendaRecords=[];
  return db.database.meetingAgendaRecords;
}
function agendaNormalizeLabel(value){
  return String(value||'')
    .toLowerCase()
    .replace(/[–—]/g,'-')
    .replace(/^-+\s*/,'')
    .replace(/\s+/g,' ')
    .trim();
}
function agendaIsPlaceholder(value){
  const s=String(value||'').trim().toLowerCase();
  return !s || s==='-' || s==='--' || s==='tba' || /^[.·•…:_\-–—\s]+$/.test(s) || s.includes('choose speaker') || s.includes('path...') || s.includes('project...') || s.includes('time...');
}
function agendaParseDate(value){
  if(value===null||value===undefined||value==='')return '';
  if(value instanceof Date && !isNaN(value))return `${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,'0')}-${String(value.getDate()).padStart(2,'0')}`;
  let raw=String(value).trim();
  // WhatsApp often produces ordinal dates and sometimes removes the space before the year: October 9th2026.
  raw=raw.replace(/^[^A-Za-z0-9]+/,'').trim()
    .replace(/(\d{1,2})(st|nd|rd|th)\b|(\d{1,2})(st|nd|rd|th)(?=\d{4})/ig,'$1$3 ')
    .replace(/,\s*(?=\d{4}\b)/g,' ')
    .replace(/\s+/g,' ').trim();
  if(/^\d{5}(?:\.\d+)?$/.test(raw)){
    const serial=Number(raw);
    const utc=Date.UTC(1899,11,30)+serial*86400000;
    return new Date(utc).toISOString().slice(0,10);
  }
  if(/^\d{4}-\d{2}-\d{2}/.test(raw))return raw.slice(0,10);
  let m=raw.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/);
  if(m){
    let y=Number(m[3]);if(y<100)y+=2000;
    const d=Number(m[1]),mo=Number(m[2]);
    if(d>=1&&d<=31&&mo>=1&&mo<=12)return `${y}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
  }
  const months={jan:1,january:1,feb:2,february:2,mar:3,march:3,apr:4,april:4,may:5,jun:6,june:6,jul:7,july:7,aug:8,august:8,sep:9,sept:9,september:9,oct:10,october:10,nov:11,november:11,dec:12,december:12};
  const noWeekday=raw.replace(/^(?:mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun)[a-z]*\.?,?\s+/i,'').replace(/,/g,' ').replace(/\s+/g,' ').trim();
  let natural=noWeekday.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if(natural){
    const mo=months[natural[2].toLowerCase()];
    if(mo)return `${natural[3]}-${String(mo).padStart(2,'0')}-${String(Number(natural[1])).padStart(2,'0')}`;
  }
  natural=noWeekday.match(/^([A-Za-z]+)\s+(\d{1,2})\s+(\d{4})$/);
  if(natural){
    const mo=months[natural[1].toLowerCase()];
    if(mo)return `${natural[3]}-${String(mo).padStart(2,'0')}-${String(Number(natural[2])).padStart(2,'0')}`;
  }
  const d=new Date(raw);
  return isNaN(d)?'':`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function agendaFirstParsedDateInRange(grid,startRow,endRow,col){
  for(let r=Math.max(0,startRow||0);r<=Math.min(grid.length-1,endRow==null?Math.min(4,grid.length-1):endRow);r++){
    const parsed=agendaParseDate(grid?.[r]?.[col]);
    if(parsed)return parsed;
  }
  return '';
}
function agendaPrettyDate(iso){
  if(!iso)return 'Date not set';
  const d=new Date(`${iso}T12:00:00`);
  return isNaN(d)?iso:d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'});
}
function agendaTemplateKey(value){
  const raw=String(value||'regular4');
  const direct=['regular5','regular4','regular3','regular2','regular1','edu3','edu2','installation','marathon'];
  return AGENDA_TEMPLATES[raw]?.alias||(direct.includes(raw)?raw:'regular4');
}
function agendaTemplatePrefs(){
  if(!db.database)ensureCentralDatabase(db);
  if(!db.database.agendaTemplatePrefs||typeof db.database.agendaTemplatePrefs!=='object')db.database.agendaTemplatePrefs={};
  return db.database.agendaTemplatePrefs;
}
function agendaClubTemplate(clubNumber){
  return agendaTemplateKey(agendaTemplatePrefs()[normalized(clubNumber)]||'classic');
}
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
function setAgendaTemplate(value){
  const key=agendaTemplateKey(value);
  const select=$('agendaEditTemplate');
  const preview=$('agendaPreviewTemplateSelect');
  if(select)select.value=key;
  if(preview)preview.value=key;
  saveAgendaTemplatePreference(key);
}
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
function agendaStableRandomStyleV374(record){
  // A varied yet deterministic choice per meeting: no flicker on re-render/export.
  // Include meeting identity so separate meetings of the same club may have distinct styles.
  const key=[record?.clubNumber||'',record?.clubName||'',record?.meetingDate||'',record?.id||''].join('|');
  let hash=2166136261;
  for(let i=0;i<key.length;i++)hash=Math.imul(hash^key.charCodeAt(i),16777619)>>>0;
  return AGENDA_AUTO_VARIANTS_V374[hash%AGENDA_AUTO_VARIANTS_V374.length];
}
function agendaVisualStyleAuto(record){
  return agendaClubStyleMatchV374(record)||agendaStableRandomStyleV374(record);
}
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
function agendaVisualStyle(record){
  if(agendaVisualStyleChoice==='ubudClassic')agendaVisualStyleChoice='stcFlipped';
  return agendaVisualStyleChoice==='auto'?agendaVisualStyleAuto(record):agendaVisualStyleChoice;
}
function agendaStyleApply(value){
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
function agendaNextMeetingAfter(club,dateISO){
  if(!club||!dateISO)return '';
  const d=new Date(`${dateISO}T12:00:00`);
  if(isNaN(d))return '';
  d.setDate(d.getDate()+1);
  const start=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  return agendaNextMeetingDateForClub(club,start);
}
function agendaClubDefaultValues(club,dateISO=''){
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
    venue:p.locationTitle||p.publicLocation||[club.city,club.island].filter(Boolean).join(' · '),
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
function agendaRecordsForClub(clubNumber){
  const key=normalized(clubNumber||'');
  return agendaStore().filter(r=>normalized(r.clubNumber)===key);
}
function agendaPreferredRecordForClub(clubNumber){
  const rows=agendaRecordsForClub(clubNumber);
  if(!rows.length)return null;
  const club=(db.clubs||[]).find(c=>normalized(c.number)===normalized(clubNumber));
  const today=club?communityDisplayNow(clubTimezoneInfo(club,publicClubProfile(club)).alias).iso:new Date().toISOString().slice(0,10);
  const upcoming=rows.filter(r=>r.meetingDate&&r.meetingDate>=today).sort((a,b)=>String(a.meetingDate).localeCompare(String(b.meetingDate)));
  if(upcoming.length)return upcoming[0];
  return rows.slice().sort((a,b)=>String(b.meetingDate||'').localeCompare(String(a.meetingDate||'')))[0]||null;
}
function agendaRefreshRecordClubData(record,club){
  if(!record||!club)return record;
  const defaults=agendaClubDefaults(club,record.meetingDate);
  record.clubNumber=club.number;
  record.clubName=club.name;
  record.area=club.area;
  // Exco is club master data, not meeting-specific data. Always refresh it from the Officer/Exco directory.
  record.exco={...(defaults.exco||{}),...(record.exco?.clubSupport?{clubSupport:record.exco.clubSupport}:{})}; /* the directory has no club support; keep the meeting's own */
  record.roles=record.roles||{};
  // Preserve imported/edited meeting roles such as Acting President; only fill genuinely blank roles.
  if(agendaIsPlaceholder(record.roles.president))record.roles.president=defaults.roles?.president||'';
  if(agendaIsPlaceholder(record.roles.saa))record.roles.saa=defaults.roles?.saa||'';
  record.timezone=record.timezone||defaults.timezone;
  record.startTime=record.startTime||defaults.startTime;
  record.venue=record.venue||defaults.venue;
  record.nextMeetingDate=record.nextMeetingDate||defaults.nextMeetingDate;
  record.template=record.template||defaults.template;
  if(record.useTmPrefix===undefined)record.useTmPrefix=!!club?.agendaUseTmPrefix;
  agendaLinkMeetingIdentities(record,club);
  return record;
}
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
function agendaClubPicked(){
  meetingClubFilterTouchedV725 = true;
  renderCommunityAgendaPrototype(true);
}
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
  record.exco={...(defaults.exco||{}),...(record.exco?.clubSupport?{clubSupport:record.exco.clubSupport}:{})}; /* the directory has no club support; keep the meeting's own */
  record.roles={...defaults.roles,...(record.roles||{})};
  if(agendaIsPlaceholder(record.roles.president))record.roles.president=defaults.roles.president;
  if(agendaIsPlaceholder(record.roles.saa))record.roles.saa=defaults.roles.saa;
  return record;
}
function agendaEditorFill(record){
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
  agendaShowClubSupport(record);
  agendaMeetingFlowEditorSummary();
  host.innerHTML=agendaSpeakerEditorHTML(record);
  if(typeof agendaAutoLookupWordOfDayForRecord==='function') agendaAutoLookupWordOfDayForRecord(record);
}
function agendaSpeakerLink(input){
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
function agendaSpeakerRowAdd(){
  const record=communityAgendaCurrentRecord();if(!record)return;
  generatedMeetingsV725.delete(record.id);
  record.speakers=agendaReadSpeakerEditor();
  record.speakers.push({name:'',title:'',pathway:'',projectNum:'',projectName:'',time:'5 - 7 minutes',evaluator:''});
  const host=$('agendaSpeakerEditor');if(host)host.innerHTML=agendaSpeakerEditorHTML(record);
}
function agendaSpeakerRowRemove(index){
  const record=communityAgendaCurrentRecord();if(!record)return;
  generatedMeetingsV725.delete(record.id);
  record.speakers=agendaReadSpeakerEditor();
  record.speakers.splice(index,1);
  const host=$('agendaSpeakerEditor');if(host)host.innerHTML=agendaSpeakerEditorHTML(record);
}
function agendaEditorSave(){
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
  agendaKeepClubSupport(record);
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
function agendaClubOptions(){
  const select=$('agendaImportClub');if(!select)return;
  const old=select.value;
  const clubs=communityScopedClubsForRole().slice().sort((a,b)=>String(a.area).localeCompare(String(b.area))||a.name.localeCompare(b.name));
  select.innerHTML=`<option value="">Choose a club</option>`+clubs.map(c=>`<option value="${esc(c.number)}">${esc(c.area)} · ${esc(c.name)}</option>`).join('');
  select.value=clubs.some(c=>String(c.number)===old)?old:'';
  agendaRefreshMemberDatalist(select.value);
}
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
function agendaExampleLoad(){
  /*@@lift:exampleRoster@@*/
  if($('agendaRosterPaste'))$('agendaRosterPaste').value=example;
  if($('agendaImportStatus')){
    $('agendaImportStatus').className='agenda-import-status';
    $('agendaImportStatus').textContent='WhatsApp example loaded · importing…';
  }
}
function agendaDurationMinutes(value,fallback=0){
  const nums=(String(value||'').match(/\d+/g)||[]).map(Number);
  if(!nums.length)return fallback;
  return nums.length>1?nums[0]:nums[0];
}
function agendaStartMinutes(record){
  const n=parseClockMinutes(record.startTime);
  return n===null?19*60:n;
}
function agendaTimeLabel(minutes){
  return formatClock12(((Math.ceil(minutes)%1440)+1440)%1440).replace(/\s*PM\b/i,'');
}
function agendaSavedFlow(record){
  const flow=record?.agendaFlow;
  return [AGENDA_FLOW_A,AGENDA_FLOW_B,AGENDA_FLOW_C].includes(flow)?flow:AGENDA_FLOW_A;
}
function agendaMeetingFlowStages(record){
  const flow=agendaMeetingFlow(record);
  if(flow===AGENDA_FLOW_B)return ['prepared','topics','break','speechEval','ge'];
  if(flow===AGENDA_FLOW_C)return ['prepared','break','topics','speechEval','ge'];
  return ['prepared','speechEval','break','topics','ge'];
}
function agendaMeetingFlowLabelV448(value){
  if(value===AGENDA_FLOW_B)return 'Speeches → Table Topics → Break → Speech Evaluations → GE Session';
  if(value===AGENDA_FLOW_C)return 'Speeches → Break → Table Topics → Speech Evaluations → GE Session';
  return 'Speeches → Speech Evaluations → Break → Table Topics → GE Session';
}
function agendaFlowChoose(value){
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
function agendaFlowCards(){
  const current=document.getElementById('agendaEditFlow')?.value||AGENDA_FLOW_A;
  document.querySelectorAll('.agenda-flow-choice-v448').forEach(btn=>{
    const active=btn.dataset.flow===current;
    btn.classList.toggle('is-active',active);
    btn.setAttribute('aria-pressed',active?'true':'false');
  });
}
function agendaUpperTimeMinutes(value,fallback=7){
  const m=String(value||'').match(/(\d+(?:\.\d+)?)\s*[-–—]\s*(\d+(?:\.\d+)?)/);
  if(m)return Math.max(1,Math.ceil(Number(m[2])));
  const one=String(value||'').match(/\d+(?:\.\d+)?/);
  return one?Math.max(1,Math.ceil(Number(one[0]))):fallback;
}
function agendaPlannedTopicsCount(record){
  const n=Number(record?.tableTopicsPlannedSpeakers);
  return Number.isFinite(n)&&n>=1?Math.min(30,Math.floor(n)):6;
}
function agendaPreparedMinutes(record,speakers){
  const list=speakers||agendaTemplateSpeakers(record,agendaTemplateConfig(record).speakerSlots);
  return list.length?list.reduce((n,sp)=>n+agendaUpperTimeMinutes(sp.time,7)+2,0):15;
}
function agendaSpeechEvaluationMinutes(record,speakers){
  const list=speakers||agendaTemplateSpeakers(record,agendaTemplateConfig(record).speakerSlots);
  return Math.ceil(list.length*AGENDA_EVALUATION_SLOT_MINUTES); // 3.5 per evaluator + 1-minute buffer, rounded up for whole-minute schedule
}
function agendaTableTopicsMinutes(record){return 3+4*agendaPlannedTopicsCount(record);}
function agendaTimerReportMinutes(record){const v=agendaPrintValue(record?.roles?.timer);return v&&!agendaIsPlaceholder(v)?1:0;}
function agendaGeRoleReportMinutes(record,role){
  const v=agendaPrintValue(record?.roles?.[role]);
  if(!v||agendaIsPlaceholder(v))return 0;
  if(role==='grammarian')return AGENDA_GRAMMARIAN_REPORT_MINUTES;
  if(role==='ahCounter')return AGENDA_AH_COUNTER_REPORT_MINUTES;
  return 0;
}
function agendaGeSupportMinutes(record){
  return agendaGeRoleReportMinutes(record,'grammarian')+agendaGeRoleReportMinutes(record,'ahCounter');
}
function agendaGeSessionMinutes(record){
  return agendaTteMinutesV407(record)+agendaGeSupportMinutes(record)+agendaTimerReportMinutes(record)+AGENDA_GE_TEAM_BUFFER_MINUTES+AGENDA_GE_REPORT_MINUTES;
}
function agendaBreakMinutes(record){
  const raw=record?.breakDurationMinutes;
  if(raw==null||String(raw).trim()==='')return 10;
  const n=Number(raw);
  return Number.isFinite(n)?Math.max(1,Math.min(60,Math.round(n))):10;
}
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
function agendaHasTteV407(record){
  const value=agendaPrintValue(record?.roles?.tableTopicsEvaluator);
  return !!value && !agendaIsPlaceholder(value);
}
function agendaTteMinutesV407(record){return agendaHasTteV407(record)?5:0;}
function agendaSupportListV407(record){
  const r=record?.roles||{};
  return [['Documentation',r.documentation],['Registration',r.registration],['Befriend Guests',r.guestGreeter]]
    .filter(([,value])=>{
      const name=agendaPrintValue(value);
      return !!name&&!agendaIsPlaceholder(name)&&!/^(?:unassigned|not assigned|none|n\/?a|nil)$/i.test(name.trim());
    });
}
function agendaSupportSidebarV407(record,options={}){
  // Leave missing roles out, and hide the entire support card if none are assigned.
  const entries=agendaSupportListV407(record);
  if(!entries.length)return '';
  const isBsc=options.bsc===true;
  const bscLabels={Documentation:'documentation',Registration:'registration','Befriend Guests':'befriend guest'};
  return `<div class="agenda-support-v407${isBsc?' agenda-support-bsc-v456':''}"><div class="agenda-support-title-v407">Meeting support</div>${entries.map(([role,value])=>`<div class="agenda-support-row-v407"><span>${esc(isBsc?(bscLabels[role]||role.toLowerCase()):(role==='Befriend Guests'?'Befriend Guest':role))}</span><b>${esc(agendaMeetingPersonName(value,record)||agendaPrintValue(value))}</b></div>`).join('')}</div>`;
}
function agendaMeetingRenderRoles(record){
  const original=record?.roles||{};
  return {...original,
    president:agendaPrintValue(original.actingPresident)||original.president||'',
    saa:agendaPrintValue(original.actingSaa)||original.saa||''};
}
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
function communityAgendaCurrentRecord() {
  if (activeMeetingIdV725 === undefined) activeMeetingIdV725 = savedMeetingV725()?.id ?? null;
  const legacy = db.ui?.sharedMeetingContext;
  const id = activeMeetingIdV725 ?? (legacy?.source === 'agenda' ? legacy.agendaRecordId : '');
  if (!id) return null;
  const record = agendaStore().find(r => r.id === id);
  return record && meetingClubAllowedV725(record.clubNumber) ? record : null;
}
function agendaMeetingOpen(id) {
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
function agendaWorkspaceView(keepClubFilter = false) {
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
function agendaSafeValue(value,fallback='TBA'){
  return agendaIsPlaceholder(value)?fallback:String(value).trim();
}
function agendaPrintValue(value){
  return agendaIsPlaceholder(value)?'':String(value).trim();
}
function agendaClubNumberDisplay(value){
  const raw=String(value||'').replace(/\D/g,'').replace(/^0+(?=\d)/,'');
  return raw||'—';
}
function agendaTermLabel(record){
  const d=new Date(`${record.meetingDate||new Date().toISOString().slice(0,10)}T12:00:00`);
  if(isNaN(d))return '2026 - 2027';
  const y=d.getFullYear(),m=d.getMonth()+1;
  return m>=7?`${y} - ${y+1}`:`${y-1} - ${y}`;
}
function agendaPrettyDateLong(iso){
  if(!iso)return 'Date TBA';
  const d=new Date(`${iso}T12:00:00`);
  return isNaN(d)?iso:d.toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'});
}
function agendaTemplateConfig(record){
  const key=agendaTemplateKey(record.template);
  const t=AGENDA_TEMPLATES[key]||AGENDA_TEMPLATES.regular4;
  return {key,label:t.label,speakerSlots:t.speakerSlots||4,education:!!t.education,installation:!!t.installation,marathon:!!t.marathon};
}
function agendaTemplateSpeakers(record,count){
  return (record.speakers||[])
    .filter(s=>s&&(s.name||s.title||s.pathway||s.projectNum||s.projectName||s.evaluator))
    .slice(0,count);
}
function agendaVenueLinesV417(record, fallback=''){
  const venue=agendaPrintValue(record?.venue)||agendaPrintValue(fallback);
  if(/senjadibali\s*sanur|senjadi\s*bali\s*sanur/i.test(venue) || /senjadibali\s*sanur|senjadi\s*bali\s*sanur/i.test(String(fallback||''))){
    return ['Senjadibali Sanur','Bypass Ngurah Rai 385','Sanur, Bali'];
  }
  return String(venue||'').split(/\s*(?:\n|·|\|)\s*/).map(v=>v.trim()).filter(Boolean);
}
function agendaVenueLinesHTMLV417(record, fallback=''){
  return agendaVenueLinesV417(record,fallback).map((line,i)=>`<span class="agenda-venue-line-v417 ${i===0?'is-name':''}">${esc(line)}</span>`).join('');
}
function agendaPrintZoneFreeV417(value){
  return String(value||'').replace(/\s*(?:\s*[·|,]\s*)?\b(?:WIB|WITA|WIT)\b\s*/gi,' ').replace(/\s{2,}/g,' ').trim();
}
function agendaBtcSidebarPair(label,value){
  if(!value||agendaIsPlaceholder(value))return '';
  return `<div class="btc-side-pair"><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`;
}
function agendaFormalMemberName(value,clubNumber=''){
  const raw=agendaPrintValue(value);
  if(!raw)return '';
  const hit=resolveMemberIdentity(raw,clubNumber);
  return hit?.canonicalName||raw;
}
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
function agendaBtcSection(time,title,rightLabel='Toastmasters In-Charge',kind='blue'){
  return `<div class="btc-program-row btc-section ${kind==='red'?'is-red':''}"><div class="btc-time">${esc(time||'')}</div><div class="btc-program">${esc(title)}</div><div class="btc-person">${esc(rightLabel||'')}</div></div>`;
}
function agendaBtcRow(length,program,person='',opts={}){
  return `<div class="btc-program-row btc-detail ${opts.className||''}"><div class="btc-length">${esc(length||'')}${opts.reportMinutes?`<small class="btc-ge-report-duration-v423">${esc(String(opts.reportMinutes))} mins</small>`:''}</div><div class="btc-program">${program}</div><div class="btc-person">${person?esc(person):''}</div></div>`;
}
function agendaBtcTimer(name){
  return agendaBtcRow('',`<div class="btc-timer-line"><span>Timer's Report</span></div>`,agendaSafeValue(name,''),{className:'btc-timer-row'});
}
function agendaTimeRangeDisplayV415(v){return String(v||'').replace(/\bminutes\b/gi,'mins');}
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
function agendaBtcEducationTable(record){
  const e=record.education||{};
  const rawSpeaker=String(e.speaker||'').trim();
  let displaySpeaker=agendaMeetingPersonName(e.speaker,record);
  if(/\bDTM\b/i.test(rawSpeaker)){
    displaySpeaker='DTM '+String(displaySpeaker||rawSpeaker).replace(/\b(?:DTM|TM)\b[.,]?/gi,'').replace(/\s+/g,' ').trim();
  }
  return `${agendaBtcRow(`${Math.max(10,agendaUpperTimeMinutes(e.time,15))}'`,`<div class="btc-speech"><strong>${esc(agendaPrintValue(e.title)||'Education Session')}</strong><span>${esc(agendaTimeRangeDisplayV415(agendaPrintValue(e.time)||'15 mins'))}</span></div>`,displaySpeaker,{className:'btc-education-row'})}${agendaPrintValue(e.description)?agendaBtcRow('',`<span class="btc-subline">${esc(agendaPrintValue(e.description))}</span>`,''):''}`;
}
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
function agendaThemeCopyV462(raw,fallback='Regular Meeting'){
  const parts=agendaThemePartsV424(agendaPrintValue(raw));
  return `<span class="agenda-theme-title-v462">${esc(parts.title||fallback)}</span>${parts.hasSubtitle?`<span class="agenda-theme-subtitle-v462">${esc(parts.subtitle)}</span>`:''}`;
}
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
function agendaFormalCredentialName(value,clubNumber=''){
  const raw=agendaPrintValue(value);if(!raw)return '';
  const hit=resolveMemberIdentity(raw,clubNumber);
  if(!hit)return raw;
  return `${hit.canonicalName}${memberIsDTM(hit.member)?', DTM':''}`;
}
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
    ['club support',agendaClubSupportName(record)]
  ].filter(([,v])=>v);
}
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
function agendaBscEvaluationList(record){
  const speakers=(record.speakers||[]).filter(s=>agendaPrintValue(s.name));
  return `<div class="bsc-eval-list">${speakers.map(s=>{
    const evaluator=agendaMeetingPersonName(s.evaluator,record)||agendaPrintValue(s.evaluator)||'—';
    const speaker=agendaMeetingPersonName(s.name,record,{memberKey:s.memberKey})||agendaPrintValue(s.name)||'—';
    return `<div class="bsc-eval-line"><strong>${esc(evaluator)}</strong><span>evaluating ${esc(speaker)}</span></div>`;
  }).join('')}</div>`;
}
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
function agendaBscThemePartsV423(raw){
  const value=agendaPrintValue(raw)||'Theme not set';
  return agendaThemePartsV424(value);
}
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
          <div class="bsc-brand-line"><img class="bsc-wordmark-logo" src="__HDG_DATA_92834075077d__" alt="Bali Speakers Club"><div class="bsc-club-id">CLUB: ${esc(clubNum)}<br>DISTRICT 87 – DIVISION G – AREA ${esc(String(area).replace(/^G/i,''))}</div></div>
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
function agendaStcDisplayTime(time){
  const n=parseClockMinutes(String(time||''));
  if(n===null)return agendaPrintValue(time)||'Time to be confirmed';
  const h=Math.floor(n/60),m=n%60;
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
}
function agendaStcAt(minutes){
  const n=((Math.round(minutes)%1440)+1440)%1440;
  return `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
}
function agendaStcPerson(value,record){
  return agendaMeetingPersonName(value,record)||agendaPrintValue(value)||'';
}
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
function agendaStcSection(number,label){
  return `<div class="stc-session"><strong>${String(number).padStart(2,'0')} | ${esc(label.toUpperCase())}</strong></div>`;
}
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
function agendaStcThemeHTMLV459(raw){
  const theme=agendaThemePartsV424(agendaPrintValue(raw));
  return `<div class="stc-theme${theme.hasSubtitle?' stc-theme-with-subtitle-v459':''}"><span class="stc-theme-title-v459">${esc(theme.title||'Meeting Agenda')}</span>${theme.hasSubtitle?`<span class="stc-theme-subtitle-v459">${esc(theme.subtitle)}</span>`:''}</div>`;
}
function agendaV370Officers(record){
  const ex=record?.exco||{};
  const fields=[
    ['President',ex.president],['VP Education',ex.vpEducation],['VP Membership',ex.vpMembership],
    ['VP Public Relations',ex.vpPr],['Secretary',ex.secretary],['Treasurer',ex.treasurer],
    ['Sergeant at Arms',ex.saa],['Immediate Past President',ex.immediatePastPresident]
  ];
  return fields.map(([role,value])=>[role,agendaPrintValue(value)?agendaFormalCredentialName(value,record.clubNumber):'']).filter(([,name])=>name);
}
function agendaV370Club(record){
  return (db.clubs||[]).find(c=>normalized(c.number)===normalized(record.clubNumber))||null;
}
function agendaDivisionV646(meta){const a=String(meta&&meta.area||'').trim();return /^[A-Z]/.test(a)?a[0]:'';}
function agendaDistrictLineV646(meta){const d=agendaDivisionV646(meta);return d?`District 87 · Division ${d}`:'District 87';}
function agendaV370Meta(record){
  const club=agendaV370Club(record);
  const profile=club?publicClubProfile(club):{};
  const area=record.area||club?.area||'';
  const timezone=agendaPrintValue(record.timezone)||(club?clubTimezoneInfo(club,profile).alias:'')||'';
  const lines=[agendaPrintValue(record.venue)||agendaPrintValue(profile.publicLocation)||agendaPrintValue(profile.locationTitle),agendaPrintValue(profile.locationAddress)].filter(Boolean);
  const location=agendaVenueLinesV417(record,[...new Map(lines.map(l=>[normalized(l),l])).values()].join(' · ')).join(' · ');
  return {club,profile,area,timezone,location,logo:agendaToastmastersLogoUrl(),date:agendaPrettyDateLong(record.meetingDate||''),social:agendaPrintValue(profile.instagram||''),schedule:agendaPrintValue(profile.meetingSchedule||''),term:agendaTermLabel(record)};
}
function agendaV370OfficerHTML(record,kind){
  return agendaV370Officers(record).map(([role,name])=>`<div class="${kind}-officer"><b>${esc(role)}</b><span>${esc(name)}</span></div>`).join('');
}
function agendaV370Row(t,duration,title,person='',kind=''){
  return `<div class="v370-program-row ${kind?'v370-'+kind:''}">
    <span class="v370-time">${esc(t||'')}</span><span class="v370-duration">${esc(duration||'')}</span>
    <div class="v370-program">${title}</div><div class="v370-person">${esc(person||'')}</div>
  </div>`;
}
function agendaV370Section(title,right='Person in charge',startClock=''){
  // The colored section markers show the actual scheduled session start, not an added duration.
  const clock=startClock?` data-section-start="${esc(startClock)}"`:'';
  return `<div class="v370-program-section"${clock}><span></span><span></span><b>${esc(title)}</b><b>${esc(right)}</b></div>`;
}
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
function agendaV370Word(record){
  const w=record.wordOfDay||{},word=agendaPrintValue(w.word),pron=agendaPrintValue(w.pronunciation),def=agendaPrintValue(w.definition);
  return `<div class="v370-word"><strong>WORD OF THE DAY</strong><span>${word?`<b>${esc(word)}</b>`:''}${pron?` <em>${esc(pron)}</em>`:''}${def?`<small>${esc(def)}</small>`:''}</span></div>`;
}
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
function agendaShortPersonV609(display){
  const m=String(display||'').trim().match(/^(?:(DTM|TM)\s+)?(.*?)(?:\s*(\([^()]*\)))?$/);
  if(!m||!m[2])return String(display||'').trim();
  const tokens=m[2].split(/\s+/).filter(Boolean),skip=/^(?:i|ni|ir|dr)$/i;
  let name=tokens.join(' ');
  if(tokens.length>1)name=tokens.find(t=>!skip.test(t))||tokens[0];
  return [m[1],name,m[3]].filter(Boolean).join(' ');
}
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
function agendaA4HTML(record){
  const design=agendaVisualStyle(record);
  const html=design==='mbtc2026'?agendaMbtc2026A4HTML(record):['mbtc2025','baliTnc','makassarGrid'].includes(design)?agendaV372A4HTML(record,design):design==='stc'?agendaStcA4HTML(record):design==='stcFlipped'?agendaStcFlippedA4HTML(record):design==='bsc'?agendaBscA4HTML(record):design==='bintulu'?agendaBintuluA4HTML(record):design==='btcClassic'?agendaClassicA4HTML(record,'btcClassic'):design==='ubudClassic'?agendaClassicA4HTML(record,'ubudClassic'):agendaBtcA4HTML(record);
  return html.replace(/(\b\d{1,2}[:.]\d{2})\s*PM\b/gi,'$1');
}
function agendaGenerate(){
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
function agendaRecordView(){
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


/* ================= parts ================= */

/* compact pathway and project pickers */
function agendaPartPickers(){
(function(){
  let activePicker=null;
  function pickerEl(){
    let el=document.getElementById('tmCompactPicker');
    if(el)return el;
    el=document.createElement('div');el.id='tmCompactPicker';el.className='tm-compact-picker';
    el.innerHTML=`<div class="tm-compact-picker-head"><div class="tm-compact-picker-title-row"><div><strong id="tmCompactPickerTitle">Select</strong><small id="tmCompactPickerSubtitle"></small></div><button class="tm-picker-close" id="tmPickerClose" type="button">×</button></div><div class="tm-compact-picker-search"><input id="tmCompactPickerSearch" type="search" autocomplete="off" placeholder="Search…"></div></div><div class="tm-compact-picker-list" id="tmCompactPickerList"></div>`;
    document.body.appendChild(el);
    el.querySelector('#tmPickerClose').onclick=closeCompactPicker;
    el.querySelector('#tmCompactPickerSearch').addEventListener('input',()=>activePicker?.render?.());
    document.addEventListener('mousedown',e=>{if(el.classList.contains('open')&&!el.contains(e.target)&&!activePicker?.anchor?.contains(e.target))closeCompactPicker();});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&el.classList.contains('open'))closeCompactPicker();});
    window.addEventListener('resize',()=>{if(activePicker)positionPicker(activePicker.anchor);});
    window.addEventListener('scroll',()=>{if(activePicker)positionPicker(activePicker.anchor);},true);
    return el;
  }
  function closeCompactPicker(){pickerEl().classList.remove('open');activePicker=null;}
  window.closeCompactPicker=closeCompactPicker;
  function positionPicker(anchor){
    const el=pickerEl(),r=anchor.getBoundingClientRect(),vw=window.innerWidth,vh=window.innerHeight,w=Math.min(460,vw-24);
    el.style.width=w+'px';
    const left=Math.max(12,Math.min(r.left,vw-w-12));
    el.style.left=left+'px';
    const desired=Math.min(el.scrollHeight||500,Math.min(vh*.70,620));
    const roomBelow=vh-r.bottom-12,roomAbove=r.top-12;
    if(roomBelow>=Math.min(280,desired)||roomBelow>=roomAbove){el.style.top=(r.bottom+7)+'px';el.style.bottom='auto';}
    else{el.style.top='auto';el.style.bottom=(vh-r.top+7)+'px';}
  }
  function setHeader(title,subtitle){const el=pickerEl();el.querySelector('#tmCompactPickerTitle').textContent=title;el.querySelector('#tmCompactPickerSubtitle').textContent=subtitle||'';const s=el.querySelector('#tmCompactPickerSearch');s.value='';s.placeholder=title==='Select Pathway'?'Search pathway…':'Search project…';setTimeout(()=>s.focus(),0);}

  function pathwayOption(meta,current){
    return `<button type="button" class="tm-picker-option${normalized(current)===normalized(meta.name)?' is-selected':''}" data-path="${esc(meta.name)}">${pathwayBadgeHTML(meta.name)}<span class="tm-picker-option-body"><span class="tm-picker-option-title">${esc(meta.name)}</span><span class="tm-picker-option-sub"><span class="tm-picker-pill ${esc(meta.category)}">${esc(meta.code)} · ${esc(meta.category)}</span>${meta.credential?`<span class="tm-picker-pill">${esc(meta.credential)}</span>`:''}</span></span></button>`;
  }
  function projectOption(p,current){
    const selected=standardProjectKey(current)===standardProjectKey(p.code);
    return `<button type="button" class="tm-picker-option${selected?' is-selected':''}" data-code="${esc(p.code)}" data-project-name="${esc(p.name)}"><span class="tm-picker-project-code">${esc(p.code)}</span><span class="tm-picker-option-body"><span class="tm-picker-option-title">${esc(p.name)}</span><span class="tm-picker-option-sub"><span class="tm-picker-pill">${p.type==='elective'?'Elective':'Required'}</span>${p.time?`<span class="tm-picker-pill">${esc(p.time)}</span>`:'<span class="tm-picker-pill">Manual timer</span>'}</span></span></button>`;
  }
  function renderPathwayPicker(){
    if(!activePicker)return;const el=pickerEl(),q=el.querySelector('#tmCompactPickerSearch').value.trim().toLowerCase(),list=el.querySelector('#tmCompactPickerList');
    const groups=['current','vintage','legacy'];
    let html='';
    groups.forEach(g=>{const arr=ALL_PATHWAYS.filter(p=>p.category===g&&(!q||`${p.name} ${p.code} ${p.focus||''}`.toLowerCase().includes(q)));if(!arr.length)return;html+=`<div class="tm-picker-group-label">${g}</div><div class="tm-picker-grid">${arr.map(p=>pathwayOption(p,activePicker.input.value)).join('')}</div>`;});
    list.innerHTML=html||'<div class="tm-picker-empty">No pathway matches your search.</div>';
    list.querySelectorAll('[data-path]').forEach(btn=>btn.onclick=()=>{activePicker.input.value=btn.dataset.path;if(activePicker.input.classList.contains('agenda-sp-pathway'))agendaPathwayChanged(activePicker.input);else{normalizeMemberPathwayInput(activePicker.input);refreshPathwayInputBadge(activePicker.input);}closeCompactPicker();});
    positionPicker(activePicker.anchor);
  }
  function renderProjectPicker(){
    if(!activePicker)return;const el=pickerEl(),q=el.querySelector('#tmCompactPickerSearch').value.trim().toLowerCase(),list=el.querySelector('#tmCompactPickerList');
    const path=activePicker.pathway,meta=pathwayMeta(path),pool=meta?pathwayProjectChoices(path):allKnownPathwayProjects();
    let html='';
    const levels=[1,2,3,4,5];
    levels.forEach(level=>{const arr=pool.filter(p=>p.level===level&&(!q||`${p.code} ${p.name} ${p.time||''}`.toLowerCase().includes(q)));if(!arr.length)return;html+=`<div class="tm-picker-group-label">Level ${level}</div>${arr.map(p=>projectOption(p,activePicker.input.value)).join('')}`;});
    list.innerHTML=html||'<div class="tm-picker-empty">No project matches your search.</div>';
    list.querySelectorAll('[data-code]').forEach(btn=>btn.onclick=()=>{const input=activePicker.input;
      const row=input.closest('.agenda-speaker-edit-row');
      const name=row.querySelector('.agenda-sp-project-name');
      if(name)name.value=btn.dataset.projectName;
      input.value=btn.dataset.code;
      agendaStandardProjectChanged(input);
      closeCompactPicker();
      input.dispatchEvent(new Event('change',{bubbles:true}));});
    positionPicker(activePicker.anchor);
  }
  window.openCompactPathwayPicker=function(input){if(!input)return;activePicker={type:'pathway',input,anchor:input.closest('.compact-input-picker')||input.closest('.pathway-input-shell')||input,render:renderPathwayPicker};setHeader('Select Pathway','Current first; Vintage and Legacy remain available when needed.');pickerEl().classList.add('open');renderPathwayPicker();};
  window.openCompactProjectPicker=function(input){if(!input)return;const row=input.closest('.agenda-speaker-edit-row'),path=canonicalPathwayName(row?.querySelector('.agenda-sp-pathway')?.value||'');activePicker={type:'project',input,pathway:path,anchor:input.closest('.compact-input-picker')||input,render:renderProjectPicker};setHeader('Select Project',path||'Choose a Pathway first');pickerEl().classList.add('open');renderProjectPicker();};

  function enhancePathwayInputs(root=document){root.querySelectorAll('.pathway-input-shell').forEach(shell=>{const input=shell.querySelector('input');if(!input)return;input.readOnly=true;input.removeAttribute('list');input.classList.add('compact-picker-input');shell.classList.add('compact-input-picker');if(!shell.querySelector('.compact-picker-trigger')){const b=document.createElement('button');b.type='button';b.className='compact-picker-trigger';b.textContent='⌄';b.onclick=()=>openCompactPathwayPicker(input);shell.appendChild(b);}if(!input.dataset.compactPicker){input.dataset.compactPicker='1';input.onclick=()=>openCompactPathwayPicker(input);input.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openCompactPathwayPicker(input);}};}refreshPathwayInputBadge(input);});}

  window.renderAgendaSpeakerEditorRows=function(record){
    const speakers=Array.isArray(record?.speakers)?record.speakers:[];if(!speakers.length)return '<div class="agenda-empty-state">No prepared speakers yet. Use “+ Speaker” to add one.</div>';
    return speakers.map((s,i)=>{const hit=resolveMemberIdentity(s.name,record?.clubNumber||''),saved=hit?.member?memberPathway(hit.member):'',path=canonicalPathwayName(s.pathway||saved||''),project=standardizeAgendaProjectFields(s.projectNum||'',s.projectName||'',s.time||'',path),entry=projectCatalogEntry(path,project.projectNum,project.projectName),standardTime=!!(entry&&entry.timeVerified!==false&&entry.time),profileNote=hit?`✓ ${hit.canonicalName||s.name}${saved?` · ${pathwayDisplayName(saved)}`:''}`:'Not linked';
      return `<div class="agenda-speaker-edit-row" data-speaker-index="${i}" data-member-key="${esc(hit?.key||s.memberKey||'')}"><div class="agenda-speaker-index">${i+1}</div><div class="field"><label>Speaker</label><input class="agenda-sp-name" list="agendaMemberNames" value="${esc(s.name||'')}" onchange="agendaSpeakerMemberChanged(this)"></div><div class="field"><label>Speech title</label><input class="agenda-sp-title" value="${esc(s.title||'')}"></div><div class="field"><label>Evaluator</label><input class="agenda-sp-evaluator" list="agendaMemberNames" value="${esc(s.evaluator||'')}"></div><button class="btn ghost agenda-speaker-remove" type="button" onclick="removeAgendaSpeakerRow(${i})">×</button><div class="agenda-speaker-details"><div class="field"><label>Pathway</label><div class="agenda-sp-pathway-wrap compact-input-picker">${pathwayBadgeHTML(path)}<input class="agenda-sp-pathway compact-picker-input" value="${esc(path)}" readonly onclick="openCompactPathwayPicker(this)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openCompactPathwayPicker(this)}"><button type="button" class="compact-picker-trigger" onclick="openCompactPathwayPicker(this.parentElement.querySelector('.agenda-sp-pathway'))">⌄</button></div><div class="small pathway-category-note">${esc(pathwayCategoryLabel(path))}</div></div><div class="field agenda-project-field"><label>Project</label><div class="agenda-project-shell"><div class="compact-input-picker"><input class="agenda-sp-project-num compact-picker-input" value="${esc(project.projectNum)}" readonly onclick="openCompactProjectPicker(this)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openCompactProjectPicker(this)}"><button type="button" class="compact-picker-trigger" onclick="openCompactProjectPicker(this.parentElement.querySelector('.agenda-sp-project-num'))">⌄</button></div><div class="agenda-project-summary">${projectSummaryHTML(entry,project.time||s.time||'')}</div></div><input type="hidden" class="agenda-sp-project-name" value="${esc(project.projectName)}"><div class="agenda-manual-time-wrap" ${standardTime?'hidden':''}><label>Timer</label><input class="agenda-sp-time${standardTime?' is-hidden-standard':''}" value="${esc(project.time||s.time||'')}" ${standardTime?'readonly':''} placeholder="Enter timer manually"></div></div></div><div class="agenda-speaker-profile-note ${hit?'is-linked':'is-unlinked'}">${esc(profileNote)}</div></div>`;
    }).join('');
  };

  AE.pickerEditor=()=>{enhancePathwayInputs(document);document.querySelectorAll('#agendaSpeakerEditor .agenda-speaker-edit-row').forEach(updateAgendaProjectSummary);};
  AE.pickerProject=input=>{const row=input?.closest?.('.agenda-speaker-edit-row');if(row)updateAgendaProjectSummary(row);};
  AE.pickerPathway=input=>{const row=input?.closest?.('.agenda-speaker-edit-row');if(row){const p=row.querySelector('.agenda-sp-project-num');if(p&&p.value)agendaStandardProjectChanged(p);else updateAgendaProjectSummary(row);}};
  document.addEventListener('DOMContentLoaded',()=>{enhancePathwayInputs(document);document.querySelectorAll('#agendaSpeakerEditor .agenda-speaker-edit-row').forEach(updateAgendaProjectSummary);});
})();
}

/* linked-member note under a speaker */
function agendaPartSpeakerNote(){
(function(){
  AE.speakerNote=function(input){
    const row=input?.closest?.('.agenda-speaker-edit-row');
    const note=row?.querySelector('.agenda-speaker-profile-note');
    const record=typeof communityAgendaCurrentRecord==='function'?communityAgendaCurrentRecord():null;
    const hit=typeof resolveMemberIdentity==='function'?resolveMemberIdentity(input?.value||'',record?.clubNumber||''):null;
    if(note&&hit){note.className='agenda-speaker-profile-note is-linked';note.textContent=`✓ ${hit.canonicalName||input.value}`;}
  };
})();
}

/* prepared-speaker rows of the editor */
function agendaPartSpeakerRows(){
(function(){
  function v297ProjectSummary(p,fallback=''){
    if(!p)return `<span class="agenda-mini-summary-name">Choose project</span><span class="agenda-mini-summary-time">${esc(fallback||'Manual')}</span>`;
    const time=p.time||fallback||'Manual';
    return `<span class="agenda-mini-summary-name" title="${esc(p.name)}">${esc(p.name)}</span><span class="agenda-mini-summary-type">${p.type==='elective'?'Elective':'Required'}</span><span class="agenda-mini-summary-time">${esc(time)}</span>`;
  }

  AE.speakerRows=function(record){
    const speakers=(record?.speakers||[]);
    if(!speakers.length)return '<div class="agenda-empty-state">No prepared speakers yet. Use “+ Speaker” to add one.</div>';
    return speakers.map((s,i)=>{
      const hit=resolveMemberIdentity(s.name,record?.clubNumber||'');
      const saved=hit?.member?memberPathway(hit.member):'';
      const path=canonicalPathwayName(s.pathway||saved||'');
      const project=standardizeAgendaProjectFields(s.projectNum||'',s.projectName||'',s.time||'',path);
      const p=projectCatalogEntry(path,project.projectNum,project.projectName);
      const standard=!!(p&&p.timeVerified!==false&&p.time);
      const note=hit?`✓ ${hit.canonicalName||s.name}${saved?` · ${pathwayDisplayName(saved)}`:''}`:'Not linked';
      return `<div class="agenda-speaker-edit-row" data-speaker-index="${i}" data-member-key="${esc(hit?.key||s.memberKey||'')}">
        <div class="agenda-speaker-index">${i+1}</div>
        <div class="field"><label>Speaker</label><input class="agenda-sp-name" list="agendaMemberNames" value="${esc(s.name||'')}" onchange="agendaSpeakerMemberChanged(this)"></div>
        <div class="field"><label>Speech title</label><input class="agenda-sp-title" value="${esc(s.title||'')}"></div>
        <div class="field"><label>Evaluator</label><input class="agenda-sp-evaluator" list="agendaMemberNames" value="${esc(s.evaluator||'')}"></div>
        <button class="btn ghost agenda-speaker-remove" type="button" onclick="removeAgendaSpeakerRow(${i})" aria-label="Remove speaker">×</button>
        <div class="agenda-speaker-details">
          <div class="agenda-mini-pathway">
            <div class="agenda-mini-label">Pathway</div>
            <div class="agenda-sp-pathway-wrap compact-input-picker agenda-mini-control">${pathwayBadgeHTML(path)}<input class="agenda-sp-pathway compact-picker-input" value="${esc(path)}" readonly onclick="openCompactPathwayPicker(this)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openCompactPathwayPicker(this)}"><button type="button" class="compact-picker-trigger" onclick="openCompactPathwayPicker(this.parentElement.querySelector('.agenda-sp-pathway'))">⌄</button></div>
          </div>
          <div class="agenda-mini-project">
            <div class="agenda-mini-label">Project</div>
            <div class="agenda-mini-project-line">
              <div class="compact-input-picker agenda-mini-control"><input class="agenda-sp-project-num compact-picker-input" value="${esc(project.projectNum)}" readonly onclick="openCompactProjectPicker(this)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openCompactProjectPicker(this)}"><button type="button" class="compact-picker-trigger" onclick="openCompactProjectPicker(this.parentElement.querySelector('.agenda-sp-project-num'))">⌄</button></div>
              <div class="agenda-mini-summary">${v297ProjectSummary(p,project.time||s.time||'')}</div>
            </div>
            <input type="hidden" class="agenda-sp-project-name" value="${esc(project.projectName)}">
            <div class="agenda-manual-time-wrap" ${standard?'hidden':''}><label>Timer</label><input class="agenda-sp-time" value="${esc(project.time||s.time||'')}" placeholder="Enter timer manually"></div>
            ${standard?`<input type="hidden" class="agenda-sp-time" value="${esc(project.time||s.time||'')}">`:''}
          </div>
        </div>
        <div class="agenda-speaker-profile-note ${hit?'is-linked':'is-unlinked'}">${esc(note)}</div>
      </div>`;
    }).join('');
  };

  AE.miniSummary=function(row){
    if(!row)return;
    const host=row.querySelector('.agenda-mini-summary');
    if(!host)return;
    const path=canonicalPathwayName(row.querySelector('.agenda-sp-pathway')?.value||'');
    const code=row.querySelector('.agenda-sp-project-num')?.value||'';
    const name=row.querySelector('.agenda-sp-project-name')?.value||'';
    const time=row.querySelector('.agenda-sp-time')?.value||'';
    const p=projectCatalogEntry(path,code,name);
    host.innerHTML=v297ProjectSummary(p,time);
    const wrap=row.querySelector('.agenda-manual-time-wrap');
    if(wrap)wrap.hidden=!!(p&&p.timeVerified!==false&&p.time);
  };
})();
}

/* evaluator names; parse a pasted roster without a button */
function agendaPartAutoImport(){
(function(){
  function editorEvaluatorName(s,record){
    const raw=String(s?.evaluator||'').trim();
    if(!raw)return '';
    try{return agendaMeetingPersonName(raw,record,{memberKey:s?.evaluatorMemberKey||''})||raw;}catch(_){return raw;}
  }
  AE.evaluatorNames=function(html,record){
    const box=document.createElement('div');box.innerHTML=html;
    [...box.querySelectorAll('.agenda-speaker-edit-row')].forEach((row,i)=>{
      const input=row.querySelector('.agenda-sp-evaluator');
      const speaker=(record?.speakers||[])[i];
      if(input&&speaker)input.value=editorEvaluatorName(speaker,record);
    });
    return box.innerHTML;
  };

  let autoParseTimer=null;
  function queueAutoParse(delay=100){
    clearTimeout(autoParseTimer);
    autoParseTimer=setTimeout(()=>{
      const area=document.getElementById('agendaRosterPaste');
      if(!area)return;
      const raw=area.value||'';
      if(raw.trim().length<40||!raw.includes('\n'))return;
      try{parseAndSaveAgendaRoster();}catch(err){console.warn('Auto WhatsApp import failed',err);}
    },delay);
  }
  function bindAutoImport(){
    const area=document.getElementById('agendaRosterPaste');
    if(!area||area.dataset.autoParseBound)return;
    area.dataset.autoParseBound='1';
    area.addEventListener('paste',()=>queueAutoParse(80));
    area.addEventListener('input',e=>queueAutoParse(e.inputType==='insertFromPaste'?80:900));
  }
  document.addEventListener('DOMContentLoaded',bindAutoImport);
  setTimeout(bindAutoImport,0);
  AE.exampleParse=()=>queueAutoParse(120);
})();
}

/* new-from-club button state */
function agendaPartNewFromClub(){
(function(){
  function syncNewFromClubState(){
    const btn=document.querySelector('#communityPanelAgenda .agenda-new-from-club-v255 button');
    const club=document.getElementById('agendaImportClub');
    if(btn)btn.disabled=!club?.value;
  }
  document.addEventListener('change',e=>{if(e.target?.id==='agendaImportClub')syncNewFromClubState();});
  document.addEventListener('DOMContentLoaded',()=>setTimeout(syncNewFromClubState,0));
  AE.newFromClub=syncNewFromClubState;
})();
}

/* evaluator display names */
function agendaPartEvaluators(){
(function(){
  function v306MeetingClubNumber(record){
    const direct=String(record?.clubNumber||'').trim();
    if(direct)return direct;
    const selected=String(document.getElementById('agendaImportClub')?.value||'').trim();
    if(selected)return selected;
    const name=String(record?.clubName||'').trim();
    if(name){
      const club=(db.clubs||[]).find(c=>normalized(c.name||'')===normalized(name)||clubIdentityNames(c).some(n=>normalized(n)===normalized(name)));
      if(club?.number)return club.number;
    }
    return '';
  }
/*@@lift:evaluator@@*/
  function decorateEvaluatorInputs(html,record){
    const box=document.createElement('div');box.innerHTML=html;
    [...box.querySelectorAll('.agenda-speaker-edit-row')].forEach((row,i)=>{
      const input=row.querySelector('.agenda-sp-evaluator');
      const speaker=(record?.speakers||[])[i];
      if(!input||!speaker)return;
      input.value=v306EvaluatorDisplay(speaker.evaluator||input.value,record,speaker);
      input.setAttribute('onchange','v306AgendaEvaluatorChanged(this)');
      input.setAttribute('onblur','v306AgendaEvaluatorChanged(this)');
    });
    return box.innerHTML;
  }
  AE.evaluatorLinks=decorateEvaluatorInputs;
  window.v306AgendaEvaluatorChanged=function(input){
    const row=input?.closest?.('.agenda-speaker-edit-row');
    if(!row)return;
    const record=typeof agendaCurrentRecord==='function'?agendaCurrentRecord():null;
    const index=Number(row.dataset.speakerIndex||0);
    const speaker=record?.speakers?.[index]||{};
    input.value=v306EvaluatorDisplay(input.value,record,speaker);
  };
  /* Whole essentials card is interactive: click blank card space to focus its control. */
  document.addEventListener('click',e=>{
    const card=e.target.closest?.('#communityPanelAgenda .agenda-editor-core-grid-v253>.field');
    if(!card||e.target.matches('input,select,option,button,label'))return;
    const control=card.querySelector('input:not([type="checkbox"]),select');
    if(control){control.focus();if(control.tagName==='SELECT')try{control.showPicker?.();}catch(_){}}
  });
})();
}

/* meeting essentials layout */
function agendaPartEssentials(){
(function(){
  function formatAgendaDateV308(iso){
    const m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if(!m)return 'Choose date';
    const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    return `${Number(m[3])} ${months[Number(m[2])-1]||m[2]} ${m[1]}`;
  }
  function updatePrettyDateV308(){
    const input=document.getElementById('agendaEditDate');
    const pretty=document.querySelector('.agenda-date-pretty-v308');
    if(input&&pretty)pretty.textContent=formatAgendaDateV308(input.value);
  }
  function restructureEssentialsV308(){
    const section=document.querySelector('#communityPanelAgenda .agenda-essentials-v253');
    const grid=section?.querySelector('.agenda-editor-core-grid-v253');
    if(!section||!grid||grid.dataset.v308==='1')return;
    const fields=[...grid.children].filter(x=>x.classList.contains('field'));
    if(fields.length<5)return;
    const [date,template,theme,wod,venue]=fields;
    date.classList.add('agenda-date-card-v308');
    const pretty=document.createElement('span');
    pretty.className='agenda-date-pretty-v308';
    date.insertBefore(pretty,date.querySelector('input'));
    /* Primary: date, theme, WOD only. */
    grid.innerHTML='';
    grid.append(date,theme,wod);
    grid.dataset.v308='1';
    /* Secondary: template, venue, TM/DTM prefix. */
    let secondary=section.querySelector('.agenda-secondary-info-v308');
    if(!secondary){
      secondary=document.createElement('div');
      secondary.className='agenda-secondary-info-v308';
      secondary.innerHTML='<div class="agenda-secondary-info-title-v308">Meeting setup</div><div class="agenda-secondary-grid-v308"></div>';
      grid.after(secondary);
    }
    // v404: planning fields lead Secondary information, followed by template, venue and prefix.
    const planning=section.querySelector('.agenda-integrated-planning-v403');
    const secondaryGrid=secondary.querySelector('.agenda-secondary-grid-v308');
    if(planning && planning.parentElement!==secondary)secondary.insertBefore(planning,secondaryGrid);
    secondaryGrid.append(template,venue);
    const prefix=section.querySelector('.agenda-prefix-toggle-v253');
    if(prefix)secondary.append(prefix);
    const dateInput=document.getElementById('agendaEditDate');
    if(dateInput&&!dateInput.dataset.v308Bound){
      dateInput.dataset.v308Bound='1';
      dateInput.addEventListener('change',updatePrettyDateV308);
      dateInput.addEventListener('input',updatePrettyDateV308);
    }
    updatePrettyDateV308();
  }
  function refreshRoleCardsV308(){
    document.querySelectorAll('#communityPanelAgenda .agenda-role-grid .field').forEach(field=>{
      const input=field.querySelector('input');
      if(!input)return;
      if(!input.placeholder)input.placeholder='Unassigned';
      field.classList.toggle('has-role-v308',!!String(input.value||'').trim());
      if(!input.dataset.v308RoleBound){
        input.dataset.v308RoleBound='1';
        const sync=()=>field.classList.toggle('has-role-v308',!!String(input.value||'').trim());
        input.addEventListener('input',sync);input.addEventListener('change',sync);input.addEventListener('blur',sync);
      }
      if(!field.dataset.v308Click){
        field.dataset.v308Click='1';
        field.addEventListener('click',e=>{if(e.target===input)return;input.focus();});
      }
    });
  }
  function applyV308(){restructureEssentialsV308();refreshRoleCardsV308();updatePrettyDateV308();}
  AE.essentials=applyV308;
  document.addEventListener('DOMContentLoaded',applyV308);
  setTimeout(applyV308,0);
})();
}

/* one suggestion per person; canonical pathway names */
function agendaPartMemberList(){
(function(){
  /* Agenda member suggestions: one visible option per person, not one per alias. */
  AE.memberList=function(clubNumber){
    const list=document.getElementById('agendaMemberNames');
    if(!list)return;
    const rows=(db.memberRecords||[]).filter(m=>m&&m.active!==false&&m.name);
    const personGroups=new Map();
    rows.forEach(m=>{
      const key=String(m.memberId||'').trim()?`id:${String(m.memberId).trim()}`:`name:${normalized(m.name||'')}`;
      if(!personGroups.has(key))personGroups.set(key,[]);
      personGroups.get(key).push(m);
    });
    const people=[...personGroups.values()].map(group=>{
      const own=group.find(m=>normalized(m.clubNumber||'')===normalized(clubNumber||''));
      const rep=own||group[0];
      const canonical=String(rep.name||'').trim();
      const preferred=(typeof memberPrimaryNickname==='function'?memberPrimaryNickname(rep):'')||canonical;
      const clubs=[...new Set(group.map(m=>String(m.clubName||m.area||'').trim()).filter(Boolean))];
      return {group,rep,canonical,preferred,clubs};
    });
    const counts=new Map();
    people.forEach(p=>{const k=normalized(p.preferred);counts.set(k,(counts.get(k)||0)+1)});
    people.sort((a,b)=>{
      const aOwn=a.group.some(m=>normalized(m.clubNumber||'')===normalized(clubNumber||''))?0:1;
      const bOwn=b.group.some(m=>normalized(m.clubNumber||'')===normalized(clubNumber||''))?0:1;
      return aOwn-bOwn||a.preferred.localeCompare(b.preferred);
    });
    list.innerHTML=people.map(p=>{
      const value=(counts.get(normalized(p.preferred))||0)>1?p.canonical:p.preferred;
      const identity=value===p.canonical?p.canonical:`${p.canonical}`;
      const clubText=p.clubs.length?p.clubs.join(' / '):'Division G';
      const id=p.rep.memberId?` · #${p.rep.memberId}`:'';
      const label=`${clubText}${id} · ${identity}`;
      return `<option value="${esc(value)}" label="${esc(label)}"></option>`;
    }).join('');
  };

  function normalizeAgendaPathwayRowsV309(root=document){
    root.querySelectorAll?.('#agendaSpeakerEditor .agenda-sp-pathway').forEach(input=>{
      const canonical=canonicalPathwayName(input.value||'');
      if(canonical&&input.value!==canonical)input.value=canonical;
      const shell=input.closest('.agenda-sp-pathway-wrap');
      if(!shell)return;
      const html=pathwayBadgeHTML(canonical);
      let slot=shell.querySelector('.pathway-badge-slot');
      if(html){
        if(slot)slot.outerHTML=html;
        else input.insertAdjacentHTML('beforebegin',html);
      }else if(slot){
        slot.remove();
      }
    });
  }
  window.normalizeAgendaPathwayRowsV309=normalizeAgendaPathwayRowsV309;

  AE.memberEditor=function(record){
    try{agendaRefreshMemberDatalist(record?.clubNumber||'');}catch(_){ }
    normalizeAgendaPathwayRowsV309(document);
  };
  AE.pathwayRows=()=>normalizeAgendaPathwayRowsV309(document);
  AE.pathwayCanonical=true;
  document.addEventListener('DOMContentLoaded',()=>{
    const record=typeof agendaCurrentRecord==='function'?agendaCurrentRecord():null;
    try{agendaRefreshMemberDatalist(record?.clubNumber||'');}catch(_){ }
    normalizeAgendaPathwayRowsV309(document);
  });
  setTimeout(()=>normalizeAgendaPathwayRowsV309(document),0);
})();
}

/* pathway badges in the speaker rows; clearing an import */
function agendaPartImportReset(){
(function(){
  /* Always canonicalize every prepared-speaker Pathway before the final row reaches the DOM. */
  AE.speakerBadges=function(render,record){
    let dataChanged=false;
    (record?.speakers||[]).forEach(s=>{
      if(!s)return;
      const canonical=canonicalPathwayName(s.pathway||'');
      if(canonical && canonical!==s.pathway){s.pathway=canonical;dataChanged=true;}
    });
    const html=render(record);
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

  function resetAgendaWorkspaceFromImport(removeImportedRecord=true){
    const meetingSelect=document.getElementById('agendaMeetingSelect');
    const clubSelect=document.getElementById('agendaImportClub');
    const currentId=communityAgendaCurrentRecord()?.id||'';
    if(window.hdgV725?.confirmTimer(()=>resetAgendaWorkspaceFromImport(removeImportedRecord)))return;
    const store=typeof agendaStore==='function'?agendaStore():[];
    const current=store.find(r=>r?.id===currentId)||null;
    let removed=false;
    if(removeImportedRecord && current && current?.source?.type==='whatsapp-paste'){
      const idx=store.findIndex(r=>r?.id===current.id);
      if(idx>=0){store.splice(idx,1);removed=true;}
    }
    generatedMeetingsV725.delete(currentId);
    selectCommunityAgendaMeeting('');
    const paste=document.getElementById('agendaRosterPaste');
    if(paste)paste.value='';
    if(meetingSelect)meetingSelect.value='';
    if(clubSelect)clubSelect.value='';
    const status=document.getElementById('agendaImportStatus');
    if(status){
      status.className='agenda-import-status';
      status.textContent='Paste a WhatsApp roster, choose a club, or start a meeting manually.';
    }
    if(removed){try{saveData();}catch(_){ }}
    try{renderCommunityAgendaPrototype(true);}catch(_){try{renderCommunityAgendaRecord();}catch(__){}}
    try{renderMeetingToolsMeetingSelector();}catch(_){ }
  }
  window.resetAgendaWorkspaceFromImport=resetAgendaWorkspaceFromImport;
  window.clearAgendaPaste=function(){resetAgendaWorkspaceFromImport(true);};

  function bindEmptyRosterReset(){
    const paste=document.getElementById('agendaRosterPaste');
    if(!paste||paste.dataset.v319EmptyResetBound)return;
    paste.dataset.v319EmptyResetBound='1';
    paste.addEventListener('input',()=>{
      if(paste.value.trim())return;
      const selectedId=communityAgendaCurrentRecord()?.id||'';
      if(!selectedId)return;
      const current=(typeof agendaStore==='function'?agendaStore():[]).find(r=>r?.id===selectedId);
      if(current?.source?.type==='whatsapp-paste')resetAgendaWorkspaceFromImport(true);
    });
  }
  document.addEventListener('DOMContentLoaded',bindEmptyRosterReset);
  setTimeout(bindEmptyRosterReset,0);
})();
}

/* word of the day: status line when the editor opens */
function agendaPartWordStatus(){
(function(){
  let lastAutoKey='';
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
  AE.wordEditor=function(record){
      setTimeout(()=>{
        const fields=dictionaryFields();
        if(!fields.word)return;
        const word=cleanWord(fields.word.value);
        if(!word){setLookupStatus('Search online for IPA, part of speech and definition when needed.');return;}
        const autoKey=`${record?.id||'none'}::${word}`;
        const missing=!String(fields.pron?.value||'').trim() || !String(fields.def?.value||'').trim();
        if(missing && lastAutoKey!==autoKey){
          lastAutoKey=autoKey;
          window.agendaMaybeLookupWordOfDay(false);
        }else if(!missing){
          setLookupStatus('Definition already filled. You can still look it up again if needed.','success');
        }
      },0);
  };
})();
}

/* word of the day: dictionary lookup */
function agendaPartWordLookup(){
(function(){
  let lookupTimer=null;
  let lookupToken=0;
  let lastAutoKey='';
  function $(id){return document.getElementById(id)}
  function status(message,type=''){
    const el=$('agendaWordLookupStatus'); if(!el)return;
    el.className='agenda-word-lookup-note'+(type?` ${type}`:'');
    el.textContent=message||'Enter a word and the app will look up its pronunciation and definition.';
  }
  function cleanWord(v){return String(v||'').trim().replace(/^['"“”‘’]+|['"“”‘’]+$/g,'')}
  function parse(rows,word){
    if(!Array.isArray(rows)||!rows.length)throw new Error('No dictionary entry found');
    const entry=rows[0]||{};
    const phon=(entry.phonetics||[]).map(p=>String(p?.text||'').trim()).find(Boolean)||String(entry.phonetic||'').trim();
    let pos='',definition='';
    for(const meaning of (entry.meanings||[])){
      if(!pos&&meaning?.partOfSpeech)pos=String(meaning.partOfSpeech).trim();
      const def=(meaning?.definitions||[]).find(d=>String(d?.definition||'').trim());
      if(def){definition=String(def.definition).trim();break;}
    }
    if(!definition)throw new Error(`No definition returned for ${word}`);
    return {pronunciation:[phon,pos].filter(Boolean).join(' · '),definition};
  }
  async function lookup(force=false){
    const wordEl=$('agendaEditWord'),pronEl=$('agendaEditWordPron'),defEl=$('agendaEditWordDef');
    if(!wordEl||!pronEl||!defEl)return false;
    const word=cleanWord(wordEl.value);
    if(!word){pronEl.value='';defEl.value='';status();return false;}
    if(!force&&pronEl.value.trim()&&defEl.value.trim()){status('Pronunciation and definition are ready.','success');return true;}
    const token=++lookupToken;
    status(`Looking up “${word}”…`,'loading');
    try{
      const res=await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`,{method:'GET',headers:{Accept:'application/json'}});
      if(!res.ok)throw new Error(`Dictionary returned ${res.status}`);
      const parsed=parse(await res.json(),word);
      if(token!==lookupToken)return false;
      if(force||!pronEl.value.trim())pronEl.value=parsed.pronunciation;
      if(force||!defEl.value.trim())defEl.value=parsed.definition;
      const record=typeof communityAgendaCurrentRecord==='function'?communityAgendaCurrentRecord():null;
      if(record){
        record.wordOfDay=record.wordOfDay||{};
        record.wordOfDay.word=word;
        record.wordOfDay.pronunciation=pronEl.value.trim();
        record.wordOfDay.definition=defEl.value.trim();
        if(typeof saveData==='function')saveData();
        if(generatedMeetingsV725.has(record.id)&&typeof renderCommunityAgendaRecord==='function')renderCommunityAgendaRecord();
      }
      status(`Loaded dictionary details for “${word}”.`,'success');
      return true;
    }catch(err){
      console.error('WOD dictionary lookup failed',err);
      status(`Online lookup failed for “${word}”. You can type the pronunciation and definition manually.`,'error');
      return false;
    }
  }
  window.agendaLookupWordOfDay=lookup;
  window.agendaMaybeLookupWordOfDay=function(force=false){
    clearTimeout(lookupTimer);
    lookupTimer=setTimeout(()=>lookup(force),force?0:250);
    return true;
  };
  window.agendaScheduleWordOfDayLookup=function(){
    const word=cleanWord($('agendaEditWord')?.value||'');
    const pron=$('agendaEditWordPron'),def=$('agendaEditWordDef');
    if(pron)pron.value=''; if(def)def.value='';
    if(!word){status();return;}
    status('Waiting for the word…');
    clearTimeout(lookupTimer);
    lookupTimer=setTimeout(()=>lookup(false),800);
  };
  window.agendaAutoLookupWordOfDayForRecord=function(record){
    setTimeout(()=>{
      const word=cleanWord($('agendaEditWord')?.value||record?.wordOfDay?.word||'');
      if(!word){status();return;}
      const pron=$('agendaEditWordPron'),def=$('agendaEditWordDef');
      if(pron?.value.trim()&&def?.value.trim()){status('Pronunciation and definition are ready.','success');return;}
      const key=`${record?.id||''}|${word}`;
      if(lastAutoKey===key)return;
      lastAutoKey=key;
      lookup(false);
    },30);
  };
})();
}

/* keep pathway badges on edited rows */
function agendaPartBadgeRepair(){
(function(){
  let repairing=false;
  let saveTimer=null;

  function canonicalForInput(input){
    if(!input)return '';
    const raw=String(input.value||'').trim();
    if(!raw)return '';
    try{return canonicalPathwayName(raw)||raw;}catch(_){return raw;}
  }

  function makeBadge(canonical){
    if(!canonical)return null;
    let uri='';
    try{uri=pathwayBadgeURI(canonical)||'';}catch(_){ }
    if(!uri && window.pathwayBadgeURI){try{uri=window.pathwayBadgeURI(canonical)||'';}catch(_){ }}
    if(!uri)return null;
    const meta=(typeof pathwayMeta==='function')?pathwayMeta(canonical):null;
    const slot=document.createElement('span');
    slot.className='pathway-badge-slot';
    slot.title=meta?`${meta.name} · ${meta.category==='current'?'Current Path':meta.category==='vintage'?'Vintage Path':'Legacy Path'}`:canonical;
    const img=document.createElement('img');
    img.className=`pathway-badge-img pathway-badge-${meta?.category||'current'}`;
    img.src=uri;
    img.alt=`${meta?.name||canonical} badge`;
    slot.appendChild(img);
    return slot;
  }

  function syncRecord(row,input,canonical){
    const idx=Number(row?.dataset?.speakerIndex);
    if(!Number.isInteger(idx)||idx<0)return false;
    let record=null;
    try{record=communityAgendaCurrentRecord();}catch(_){ }
    const speaker=record?.speakers?.[idx];
    if(!speaker||!canonical||speaker.pathway===canonical)return false;
    speaker.pathway=canonical;
    clearTimeout(saveTimer);
    saveTimer=setTimeout(()=>{try{saveData();}catch(_){}},120);
    return true;
  }

  function repairOne(input){
    const row=input.closest('.agenda-speaker-edit-row');
    const shell=input.closest('.agenda-sp-pathway-wrap');
    if(!row||!shell)return;
    const canonical=canonicalForInput(input);
    if(canonical && input.value!==canonical)input.value=canonical;
    syncRecord(row,input,canonical);

    const existing=[...shell.children].filter(el=>el.classList?.contains('pathway-badge-slot'));
    const wanted=makeBadge(canonical);
    if(!wanted){existing.forEach(el=>el.remove());return;}

    // Replace every existing slot so stale/broken image state cannot survive.
    existing.forEach(el=>el.remove());
    shell.insertBefore(wanted,input);
  }

  function repairAll(root=document){
    if(repairing)return;
    repairing=true;
    try{
      const scope=root?.querySelectorAll?root:document;
      scope.querySelectorAll('#agendaSpeakerEditor .agenda-sp-pathway').forEach(repairOne);
    }finally{repairing=false;}
  }
  window.repairAgendaPathwayBadgesV326=repairAll;

  function bindObserver(){
    const host=document.getElementById('agendaSpeakerEditor');
    if(!host||host.dataset.v326BadgeObserver==='1')return;
    host.dataset.v326BadgeObserver='1';
    let queued=false;
    const queue=()=>{
      if(queued)return;queued=true;
      requestAnimationFrame(()=>{queued=false;repairAll(document);});
    };
    new MutationObserver(queue).observe(host,{childList:true,subtree:true,attributes:true,attributeFilter:['value']});
    host.addEventListener('change',e=>{if(e.target?.classList?.contains('agenda-sp-pathway'))repairAll(document);});
    queue();
  }

  // Wrap the real editor render too, but the MutationObserver is the final safety net.
  AE.badgeEditor=()=>setTimeout(()=>{bindObserver();repairAll(document);},0);

  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{bindObserver();repairAll(document);},{once:true});
  else {bindObserver();repairAll(document);}
  setTimeout(()=>{bindObserver();repairAll(document);},80);
})();
}

/* a failing agenda must not lose the meeting */
function agendaPartGenerateGuard(){
AE.generateGuard=function(run){
  const status=document.getElementById('agendaGenerateStatus');
  try{return run();}
  catch(err){
    console.error('Agenda generation failed:',err);
    if(status){
      status.className='agenda-generate-status warning';
      status.textContent=`Agenda could not be generated: ${err?.message||'runtime error'}. Your meeting data is still saved.`;
    }
    return null;
  }
};
}

/* word details sit under date, theme and word */
function agendaPartWordDetails(){
function compactWordDetails(){
  const section=document.querySelector('#communityPanelAgenda .agenda-essentials-v253');
  const grid=section?.querySelector('.agenda-editor-core-grid-v253');
  const panel=section?.querySelector('#agendaWordDetailsPanel');
  if(!section||!grid||!panel)return;
  panel.classList.add('v340-compact-word-details');
  if(grid.nextElementSibling!==panel)grid.insertAdjacentElement('afterend',panel);
}
AE.wordDetails=compactWordDetails;
document.addEventListener('DOMContentLoaded',compactWordDetails);
setTimeout(compactWordDetails,0);
}

/* Table Topics picture board tool */
function agendaPartTopicsBoard(){
const $=id=>document.getElementById(id);
  const clampCount=v=>Math.max(8,Math.min(10,Number(v)||8));
  function topicData(record){
    if(!record)return {count:8,items:[]};
    const data=window.agendaMeetingToolData(record,true);return data?.tableTopicsBoard||{count:8,items:[]};
  }
  function saveAndRefresh(record){
    if(typeof saveData==='function')saveData();
    renderAgendaTableTopicsTool(record);
    if(typeof renderAgendaPresentationPrototype==='function')renderAgendaPresentationPrototype(record,generatedMeetingsV725.has(record?.id));
  }
  AE.topicsDraw=function(record){
    const grid=$('agendaTableTopicsGrid'),countSel=$('agendaTopicPictureCount');if(!grid){window.refreshTtmImportV471?.();return;}
    if(!record){grid.innerHTML='<div class="small">Select or create a meeting first.</div>';window.refreshTtmImportV471?.();return;}
    const board=topicData(record),count=clampCount(board.count);if(countSel)countSel.value=String(count);
    grid.innerHTML=Array.from({length:count},(_,i)=>{
      const it=board.items[i]||{image:'',prompt:''},img=it.image?`<img src="${it.image}" alt="Table Topics picture ${i+1}">`:`<div class="agenda-topic-placeholder"><b>+</b><span>Add picture</span></div>`;
      return `<article class="agenda-topic-tile"><label class="agenda-topic-image" for="agendaTopicFile${i}">${img}<span class="agenda-topic-index">${String(i+1).padStart(2,'0')}</span>${it.image?'<span class="agenda-topic-change">Change</span>':''}</label><input class="agenda-topic-file" id="agendaTopicFile${i}" type="file" accept="image/*" onchange="agendaTopicPicturePicked(${i},this.files?.[0])"><div class="agenda-topic-copy"><input value="${esc(it.prompt||'')}" placeholder="Optional prompt / question" oninput="agendaTopicPromptChanged(${i},this.value)"></div></article>`;
    }).join('');
    window.refreshTtmImportV471?.();
  };
  window.agendaSetTopicPictureCount=function(value){
    const record=communityAgendaCurrentRecord();if(!record)return;const board=topicData(record);board.count=clampCount(value);while(board.items.length<board.count)board.items.push({image:'',prompt:''});saveAndRefresh(record);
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

  AE.topicsAfterRecord=function(){try{const r=communityAgendaCurrentRecord();renderAgendaTableTopicsTool(r);const b=$('agendaGenerateButton');if(b)b.textContent=(r&&generatedMeetingsV725.has(r.id))?'Regenerate agenda':'Generate agenda';}catch(_){}};
  AE.topicsAfterGenerate=function(){
    try{
      const presentation=document.querySelector('.agenda-presentation-generator');if(presentation)presentation.open=true;
      const record=communityAgendaCurrentRecord();renderAgendaTableTopicsTool(record);if(typeof renderAgendaPresentationPrototype==='function')renderAgendaPresentationPrototype(record,true);
      const status=$('agendaGenerateStatus');if(status&&status.classList.contains('success'))status.textContent='Agenda and slides generated successfully. The A4 preview and presentation storyboard are ready below.';
    }catch(err){console.error('Agenda + Slides post-generation step failed',err);}
  };
  document.addEventListener('DOMContentLoaded',()=>{try{renderAgendaTableTopicsTool(communityAgendaCurrentRecord());const b=$('agendaGenerateButton');if(b)b.textContent='Generate agenda';}catch(_){}});
}

/* design gallery */
function agendaPartGallery(){
(function(){
  const BUILTIN=[{"id":"stc","name":"Maroon Masthead · Blue Programme","club":"Surabaya Toastmasters Club","category":"Modern structured","summary":"Maroon header, officer sidebar, blue programme bands.","sourceFiles":["STC Agenda - 20260506 May 6, 2026 copy.pdf","STC Agenda - 20260708 July 08, 2026 copy.pdf"],"preview":"__HDG_DATA_fdc8359e062d__","addedFrom":"PDF examples supplied 4 Nov 2026","default":false,"requiredLogo":"toastmastersGlobePng3Color"},{"id":"bintulu","name":"Maroon Minimal · Officer Column","club":"Bintulu Speakers Club","category":"Minimal structured","summary":"Slim maroon branding with a narrow officer column.","sourceFiles":["BSC Agenda - 04 November 2026.pdf"],"preview":"__HDG_DATA_56d8a5ea0cf9__","addedFrom":"PDF example supplied 4 Nov 2026","default":false,"requiredLogo":"toastmastersGlobePng3Color"},{"id":"btcClassic","name":"Monochrome Classic · Time Grid","club":"Bali Toastmasters Club","category":"Classic table","summary":"Black-and-white timetable with duration and officer columns.","sourceFiles":["BTC14Feb.pdf"],"preview":"__HDG_DATA_368b4a38be83__","addedFrom":"PDF example supplied 4 Nov 2026","default":false,"requiredLogo":"toastmastersGlobePng3Color"},{"id":"stcFlipped","name":"Deep Blue Masthead · Maroon Programme","club":"Surabaya Toastmasters Club","category":"Modern structured · Inverted STC","summary":"Existing STC layout with inverted blue masthead and maroon programme bands.","sourceFiles":[],"preview":"","default":false,"requiredLogo":"toastmastersGlobePng3Color","kind":"built-in","createdAt":"2026-11-09"},{"id":"bsc","name":"Peach Editorial · Meeting Timeline","club":"Bali Speakers Club","category":"Modern editorial","summary":"Soft peach editorial agenda with timeline-style rows.","sourceFiles":[],"preview":"","addedFrom":"Earlier club design reference","default":false,"requiredLogo":"toastmastersGlobePng3Color"},{"id":"btc","name":"Blue Structured · Session Table","club":"Bali Toastmasters Club","category":"Table-driven","summary":"Blue session table with clear role assignments.","sourceFiles":[],"preview":"","addedFrom":"Earlier club design reference","default":false,"requiredLogo":"toastmastersGlobePng3Color"},{"id":"mbtc2026","name":"Charcoal & Teal · Word Sidebar","club":"Magical-Bali Toastmasters Club","category":"Word-first timetable","summary":"Charcoal masthead and dedicated Word of the Day sidebar.","sourceFiles":["17 April Meeting Agenda MBTC(1).pdf"],"preview":"__HDG_DATA_2074aaf3504f__","default":false,"requiredLogo":"toastmastersGlobePng3Color","kind":"built-in","createdAt":"2026-11-04"},{"id":"mbtc2025","name":"Burgundy Anniversary · Navy Programme","club":"Magical-Bali Toastmasters Club","category":"Celebration programme","summary":"Anniversary layout with burgundy blocks and navy header.","sourceFiles":["21 March Agenda(1).pdf"],"preview":"__HDG_DATA_579251089088__","default":false,"requiredLogo":"toastmastersGlobePng3Color","kind":"built-in","createdAt":"2026-11-04"},{"id":"baliTnc","name":"Navy & Gold · Workshop Sheet","club":"Bali Trainers & Coaches Toastmasters Club","category":"Education-first programme","summary":"Navy masthead, gold details, educational programme.","sourceFiles":["BT&C Agenda - 17 Oct 2026(1).pdf"],"preview":"__HDG_DATA_1c924aa60297__","default":false,"requiredLogo":"toastmastersGlobePng3Color","kind":"built-in","createdAt":"2026-11-04"},{"id":"makassarGrid","name":"Pale Blue · Detailed Programme Grid","club":"Makassar Toastmasters Club","category":"Detailed formal grid","summary":"Fine-ruled programme table and pale-blue section bands.","sourceFiles":["PHOTO-2026-10-14-16-22-04(1).jpg"],"preview":"__HDG_DATA_8dd02b9369c9__","default":false,"requiredLogo":"toastmastersGlobePng3Color","kind":"built-in","createdAt":"2026-11-04"}];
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
  AE.galleryStyle=renderLibrary;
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
}

/* label of the automatic design choice */
function agendaPartAutoStyle(){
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
  AE.autoStyleLabel=function(){
    updateAutoOption();
    if(typeof window.refreshAgendaTemplateLibraryV371==='function')window.refreshAgendaTemplateLibraryV371();
  };
  document.addEventListener('DOMContentLoaded',()=>setTimeout(updateAutoOption,0),{once:true});
  setTimeout(updateAutoOption,0);
})();
}

/* live design previews */
function agendaPartPreviews(){
(function(){
  const escV409=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const sample={id:'v409-sample',clubNumber:'',clubName:'Sample Club',area:'',meetingDate:'2026-11-06',startTime:'19:00',endTime:'21:00',timezone:'WITA',venue:'Meeting Venue',theme:'Meeting Theme',wordOfDay:'Discovery',wordOfDayDefinition:'Learning something new',template:'regular2',roles:{president:'President',saa:'SAA',tom:'Toastmaster',ttm:'Topics Master',ge:'General Evaluator',grammarian:'Grammarian',timer:'Timer',ahCounter:'Ah Counter',ballotCounter:'Ballot Counter'},speakers:[{name:'Speaker 1',title:'A New Beginning',pathway:'Presentation Mastery',projectNum:'L1P1',evaluator:'Evaluator 1',time:'4 - 6 minutes'},{name:'Speaker 2',title:'Finding Your Voice',pathway:'Persuasive Influence',projectNum:'L1P2',evaluator:'Evaluator 2',time:'5 - 7 minutes'}]};
  const previewCache=new Map();
  let previewSignature='';
  window.agendaV409LivePreview=function(style){
    const meeting=typeof communityAgendaCurrentRecord==='function'?communityAgendaCurrentRecord():null;
    const record=meeting||sample;
    const signature=JSON.stringify({id:record.id,theme:record.theme,date:record.meetingDate,template:record.template,club:record.clubNumber,roles:record.roles,speakers:record.speakers,word:record.wordOfDay,venue:record.venue,startTime:record.startTime,order:record.agendaFlow||record.meetingOrder,breakMinutes:record.breakDurationMinutes||record.breakMinutes,topics:record.plannedTableTopicsSpeakers||record.tableTopicsSpeakers,exco:record.exco,nextMeetingDate:record.nextMeetingDate,education:record.education,wordOfDay:record.wordOfDay});
    if(signature!==previewSignature){previewCache.clear();previewSignature=signature;}
    if(previewCache.has(style))return previewCache.get(style);
    let html='';
    // Render with the exact A4 output engine. Restore the active style immediately so the picker does not alter the meeting.
    const before=agendaVisualStyleChoice;
    try{agendaVisualStyleChoice=style;html=agendaA4HTML(record)||'';}
    catch(err){console.warn('Agenda gallery preview could not render',style,err);}
    finally{agendaVisualStyleChoice=before;}
    const markup=html?'<div class="v409-preview-inner" aria-hidden="true">'+html+'</div>':'<div class="v409-preview-empty">Preview unavailable</div>';
    previewCache.set(style,markup);return markup;
  };
  let resizePending=false;
  function scalePreviews(){
    resizePending=false;
    document.querySelectorAll('#agendaTemplateLibraryV371 .v371-template-photo').forEach(el=>{
      const scale=el.clientWidth/794;
      if(scale>0)el.style.setProperty('--v409-preview-scale',String(scale));
    });
  }
  function queueScale(){if(resizePending)return;resizePending=true;requestAnimationFrame(scalePreviews);}
  function compactReferences(){
    const gallery=document.getElementById('agendaTemplateLibraryV371');if(!gallery)return;
    const ref=gallery.querySelector('.v371-library-references');
    if(ref&&!ref.closest('.v409-reference-disclosure')){
      const details=document.createElement('details');details.className='v409-reference-disclosure';
      const sum=document.createElement('summary');sum.textContent='Saved inspiration references · optional';
      ref.parentNode.insertBefore(details,ref);details.appendChild(sum);details.appendChild(ref);
    }
    queueScale();
  }
  function updateMeetingContext(){
    const record=typeof communityAgendaCurrentRecord==='function'?communityAgendaCurrentRecord():null;
    const label=record?`${record.clubName||'Meeting'} · ${typeof agendaPrettyDate==='function'?agendaPrettyDate(record.meetingDate):record.meetingDate||'Date to be confirmed'}`:'No active meeting selected · choose or import one in Agenda';
    ['ttmMeetingContextV409','slidesMeetingContextV409'].forEach(id=>{const el=document.getElementById(id);if(el)el.textContent=label;});
  }
  window.agendaMeetingContextV409=updateMeetingContext;
  let queued=false;
  AE.galleryAfterRecord=function(){
    updateMeetingContext();
    if(!queued){queued=true;requestAnimationFrame(()=>{queued=false; if(typeof window.refreshAgendaTemplateLibraryV371==='function')window.refreshAgendaTemplateLibraryV371();compactReferences();});}
  };
  if(typeof window.refreshAgendaTemplateLibraryV371==='function'){
    const original=window.refreshAgendaTemplateLibraryV371;
    window.refreshAgendaTemplateLibraryV371=function(){const ret=original.apply(this,arguments);compactReferences();return ret;};
  }
  window.addEventListener('resize',queueScale,{passive:true});
  document.addEventListener('DOMContentLoaded',()=>{
    updateMeetingContext();setTimeout(()=>{compactReferences();if(typeof window.refreshAgendaTemplateLibraryV371==='function')window.refreshAgendaTemplateLibraryV371();},35);
  },{once:true});
})();
}

/* offline A4 PDF export */
function agendaPartPdf(){
(function(){
  const encoder=new TextEncoder();
  function strBytes(str){return encoder.encode(String(str));}
  function buildJpegPdfV413(jpegData,width,height){
    const raw=atob(jpegData.split(',')[1]);
    const image=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)image[i]=raw.charCodeAt(i);
    const parts=[];let length=0;const offsets=[0];
    function add(value){const bytes=typeof value==='string'?strBytes(value):value;parts.push(bytes);length+=bytes.length;}
    function object(id,value){offsets[id]=length;add(`${id} 0 obj\n`);add(value);add('\nendobj\n');}
    const a4width=595.2756,a4height=841.8898;
    add('%PDF-1.4\n%PDF IMAGE\n');
    object(1,'<< /Type /Catalog /Pages 2 0 R >>');
    object(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    object(3,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${a4width} ${a4height}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
    offsets[4]=length;
    add(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.length} >>\nstream\n`);
    add(image);
    add('\nendstream\nendobj\n');
    const paint=`q ${a4width} 0 0 ${a4height} 0 0 cm /Im0 Do Q\n`;
    object(5,`<< /Length ${paint.length} >>\nstream\n${paint}endstream`);
    const xref=length;
    add('xref\n0 6\n0000000000 65535 f \n');
    for(let i=1;i<=5;i++)add(`${String(offsets[i]).padStart(10,'0')} 00000 n \n`);
    add(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    return new Blob(parts,{type:'application/pdf'});
  }
  function inlineStylesV413(){
    // Embed verified standard Montserrat faces (not Montserrat Alternates) in the isolated SVG document.
    return Array.from(document.querySelectorAll('style')).map(x=>x.textContent||'').join('\n').replace(/]]>/g,']]]]><![CDATA[>');
  }
  // v414: SVG <foreignObject> captures in WebKit can omit nested data-URI images
  // even when the rest of the agenda renders correctly. Paint the real DOM's
  // logo artwork over the captured page before encoding the PDF. Coordinates
  // come from the visible A4 page so the logo retains the original position.
  async function overlayAgendaLogosV414(canvas,page){
    const pageRect=page.getBoundingClientRect();
    if(!(pageRect.width>0&&pageRect.height>0))return;
    const logos=Array.from(page.querySelectorAll('img')).filter(img=>{
      const alt=img.getAttribute('alt')||'';
      return /toastmasters|logo|globe/i.test(alt)||!!img.closest('[class*="logo"]');
    });
    if(!logos.length)return;
    const ctx=canvas.getContext('2d');
    for(const el of logos){
      const box=el.getBoundingClientRect();
      if(!(box.width>1&&box.height>1))continue;
      const style=getComputedStyle(el);
      if(style.display==='none'||style.visibility==='hidden'||Number(style.opacity)===0)continue;
      // Prefer the same embedded artwork that the preview actually displays.
      // The official embedded PNG is a reliable Safari fallback for its SVG.
      const candidates=[el.currentSrc,el.getAttribute('src')];
      if(/toastmasters|globe/i.test(el.getAttribute('alt')||'')){
        candidates.push(window.AGENDA_OFFICIAL_GLOBE_PNG_V373);
      }
      let logo=null;
      for(const src of candidates){
        if(!src||!/^data:image\/(?:png|jpeg|jpg|webp|svg\+xml);/i.test(src))continue;
        try{
          const img=new Image();
          img.src=src;
          if(typeof img.decode==='function')await img.decode();
          else await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;});
          if(img.naturalWidth>0&&img.naturalHeight>0){logo=img;break;}
        }catch(_){ /* Try the next built-in artwork. */ }
      }
      if(!logo)continue;
      const x=(box.left-pageRect.left)/pageRect.width*canvas.width;
      const y=(box.top-pageRect.top)/pageRect.height*canvas.height;
      const w=box.width/pageRect.width*canvas.width;
      const h=box.height/pageRect.height*canvas.height;
      if(![x,y,w,h].every(Number.isFinite)||w<=0||h<=0)continue;
      // Honor object-fit:contain, which is used by the agenda logo slots.
      let dx=x,dy=y,dw=w,dh=h;
      if((style.objectFit||'fill')==='contain'){
        const factor=Math.min(w/logo.naturalWidth,h/logo.naturalHeight);
        dw=logo.naturalWidth*factor;dh=logo.naturalHeight*factor;
        dx=x+(w-dw)/2;dy=y+(h-dh)/2;
      }
      ctx.drawImage(logo,dx,dy,dw,dh);
    }
  }
  // v453: A PDF capture must have the same selector ancestry and physical A4
  // dimensions as the live agenda. Previously we rendered a detached <article>
  // (losing #communityPanelAgenda-dependent typography/image rules) and then
  // overlaid logos measured in a different coordinate system.
  function agendaA4ExportStageV453(page){
    const width=794,height=1123;
    const stage=document.createElement('div');
    stage.id='communityPanelAgenda';
    stage.className=page.closest('#communityPanelAgenda')?.className||'';
    stage.setAttribute('aria-hidden','true');
    stage.style.cssText='position:fixed!important;left:-20000px!important;top:0!important;width:794px!important;height:1123px!important;display:block!important;visibility:visible!important;overflow:visible!important;pointer-events:none!important;z-index:-1!important;';
    const view=document.createElement('div');
    view.id='agendaGeneratedView';
    view.style.cssText='display:block!important;visibility:visible!important;width:794px!important;height:1123px!important;overflow:visible!important;';
    const capturePage=page.cloneNode(true);
    capturePage.querySelectorAll('[contenteditable]').forEach(el=>el.removeAttribute('contenteditable'));
    capturePage.querySelectorAll('script').forEach(el=>el.remove());
    const globe=window.AGENDA_OFFICIAL_GLOBE_PNG_V373||null;
    if(globe)capturePage.querySelectorAll('img[alt*="Toastmasters"]').forEach(img=>{
      img.setAttribute('src',globe);img.removeAttribute('onerror');
    });
    capturePage.style.setProperty('display','block','important');
    capturePage.style.setProperty('position','relative','important');
    capturePage.style.setProperty('margin','0','important');
    capturePage.style.setProperty('box-shadow','none','important');
    capturePage.style.setProperty('transform','none','important');
    capturePage.style.setProperty('min-height','0','important');
    capturePage.style.setProperty('max-width','none','important');
    capturePage.style.setProperty('width',width+'px','important');
    capturePage.style.setProperty('height',height+'px','important');
    view.appendChild(capturePage);
    stage.appendChild(view);
    document.body.appendChild(stage);
    return {stage,capturePage,width,height,remove:()=>stage.remove()};
  }
  async function agendaExportImagesReadyV453(page){
    await Promise.all(Array.from(page.querySelectorAll('img')).map(img=>{
      if(img.complete&&img.naturalWidth>0)return Promise.resolve();
      return new Promise(resolve=>{
        const done=()=>resolve();
        img.addEventListener('load',done,{once:true});
        img.addEventListener('error',done,{once:true});
        setTimeout(done,1000);
      });
    }));
  }
  async function svgCaptureV413(page){
    // BSC uses the same embedded Montserrat as the rest of the agenda suite.
    // Never silently substitute a browser or system font.
    // The SVG copy uses the live editor's CSS selectors and 794x1123 A4 grid.
    // Logos are hidden in the SVG, then painted exactly once from the export
    // clone: Safari cannot reliably rasterize data-URI images in foreignObject.
    const exportStage=agendaA4ExportStageV453(page);
    const copy=exportStage.capturePage.cloneNode(true);
    // Preserve layout boxes but do not let the browser paint the logos twice.
    copy.querySelectorAll('img').forEach(img=>img.style.setProperty('visibility','hidden','important'));
    const W=exportStage.width,H=exportStage.height,scale=2;
    // Include the real ancestor selectors used throughout the app's agenda CSS.
    const xml='<div id="communityPanelAgenda" style="display:block!important;visibility:visible!important;width:794px;height:1123px"><div id="agendaGeneratedView" style="display:block!important;visibility:visible!important;width:794px;height:1123px">'+
      new XMLSerializer().serializeToString(copy)+'</div></div>';
    // A single forced, locally embedded family in the SVG eliminates the
    // foreignObject font discrepancy across templates and on Safari.
    const css=inlineStylesV413()+
      "\n#communityPanelAgenda .agenda-a4-page,#communityPanelAgenda .agenda-a4-page *,#agendaGeneratedView .agenda-a4-page,#agendaGeneratedView .agenda-a4-page *{font-family:'AgendaMontserratV415',Montserrat,sans-serif!important;}";
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><foreignObject x="0" y="0" width="${W}" height="${H}"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${W}px;height:${H}px;overflow:hidden;background:white"><style><![CDATA[${css}]]></style>${xml}</div></foreignObject></svg>`;
    const uri='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    try{
      await agendaExportImagesReadyV453(exportStage.capturePage);
      const img=new Image();
      img.src=uri;
      if(typeof img.decode==='function')await img.decode();
      else await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error('The browser could not capture the agenda artwork.'));});
      const canvas=document.createElement('canvas');canvas.width=W*scale;canvas.height=H*scale;
      const ctx=canvas.getContext('2d',{alpha:false});
      ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.scale(scale,scale);ctx.drawImage(img,0,0,W,H);
      ctx.setTransform(1,0,0,1,0,0);
      await overlayAgendaLogosV414(canvas,exportStage.capturePage);
      // A blank capture is worse than an explicit error and fallback.
      const tests=[[30,30],[W/2,180],[W/2,H/2],[W/2,H-120]];
      const colored=tests.some(([x,y])=>{const p=ctx.getImageData(Math.round(x*scale),Math.round(y*scale),1,1).data;return Math.min(...p.slice(0,3))<235;});
      if(!colored)throw new Error('The browser returned a blank agenda capture.');
      return {data:canvas.toDataURL('image/jpeg',.91),width:canvas.width,height:canvas.height};
    }finally{exportStage.remove(); /* Data URI needs no revocation. */ }
  }
  async function canvasCaptureV413(page){
    if(typeof window.html2canvas!=='function'){
      const sources=[
        'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
        'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js'
      ];
      let ready=false;
      for(const source of sources){
        if(ready)break;
        try{
          ready=await new Promise(resolve=>{
            const tag=document.createElement('script');tag.src=source;tag.async=true;
            let done=false;const finish=ok=>{if(done)return;done=true;clearTimeout(timer);if(!ok)tag.remove();resolve(ok);};
            const timer=setTimeout(()=>finish(false),5000);
            tag.onload=()=>finish(typeof window.html2canvas==='function');tag.onerror=()=>finish(false);
            document.head.appendChild(tag);
          });
        }catch(_){ }
      }
      if(typeof window.html2canvas!=='function')throw new Error('A downloadable PDF renderer could not load. Connect to the internet and retry.');
    }
    const exportStage=agendaA4ExportStageV453(page);
    const clone=exportStage.capturePage;
    try{
      await agendaExportImagesReadyV453(clone);
      // A single controlled image pass is reliable even when Safari's
      // html2canvas omits nested data-URI or SVG logos.
      const images=Array.from(clone.querySelectorAll('img'));
      images.forEach(el=>el.style.setProperty('visibility','hidden','important'));
      // The export-stage clone inherits the same v454 Montserrat selectors.
      const c=await window.html2canvas(clone,{backgroundColor:'#ffffff',scale:2,useCORS:true,allowTaint:false,logging:false,windowWidth:1200,windowHeight:1200});
      if(!c.width||!c.height)throw new Error('The agenda renderer returned an empty page.');
      images.forEach(el=>el.style.removeProperty('visibility'));
      await overlayAgendaLogosV414(c,clone);
      return {data:c.toDataURL('image/jpeg',.92),width:c.width,height:c.height};
    }finally{exportStage.remove();}
  }
  function filenameV413(record){
    const clean=s=>String(s||'').replace(/[^a-z0-9 _.-]/gi,'').trim().replace(/\s+/g,'_').slice(0,70);
    return `Agenda_${clean(record?.clubName)||'Toastmasters'}_${clean(record?.meetingDate)||'meeting'}.pdf`;
  }
  window.hdgAgendaCaptureV773=async page=>{try{return await svgCaptureV413(page);}catch(_){return await canvasCaptureV413(page);}};
  window.downloadCommunityAgendaPDFV413=async function(){
    const btn=document.getElementById('agendaDownloadPdfBtnV413');
    const status=document.getElementById('agendaGenerateStatus');
    const original=btn?.innerHTML;
    try{
      let record=typeof communityAgendaCurrentRecord==='function'?communityAgendaCurrentRecord():null;
      if(!record)throw new Error('Select a meeting before downloading.');
      if(!generatedMeetingsV725.has(record.id)){
        generateCommunityAgenda();
        record=communityAgendaCurrentRecord();
      }
      const page=document.getElementById('agendaGeneratedView')?.querySelector('.agenda-a4-page');
      if(!page)throw new Error('Generate the agenda before downloading.');
      if(btn){btn.disabled=true;btn.textContent='Creating PDF…';}
      // Require the real embedded Montserrat faces, not a fallback font.
      if(!document.fonts)throw new Error('This browser does not support reliable Montserrat PDF capture.');
      await Promise.all(['400','500','600','700','800'].map(w=>document.fonts.load(w+' 16px AgendaMontserratV415')));
      await document.fonts.ready;
      if(!['400','500','600','700','800'].every(w=>document.fonts.check(w+' 16px AgendaMontserratV415')))
        throw new Error('Embedded Montserrat could not be loaded. PDF export stopped rather than substituting another font.');
      // Explicitly verify BSC display and export share the same embedded family.
      if(page.classList.contains('bsc-agenda-page')&&!getComputedStyle(page).fontFamily.includes('AgendaMontserratV415'))
        throw new Error('BSC preview is not using Montserrat. Reload this version before exporting.');
      let capture;
      try{capture=await svgCaptureV413(page);}
      catch(err){
        console.warn('Offline PDF capture unavailable, trying browser renderer with Montserrat',err);capture=await canvasCaptureV413(page);
      }
      const blob=buildJpegPdfV413(capture.data,capture.width,capture.height);
      const href=URL.createObjectURL(blob);
      const a=document.createElement('a');a.href=href;a.download=filenameV413(record);a.style.display='none';document.body.appendChild(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(href),15000);
      if(status){status.className='agenda-generate-status success';status.textContent='A4 PDF downloaded.';}
    }catch(err){
      console.warn('Direct agenda PDF download failed',err);
      if(status){status.className='agenda-generate-status warning';status.textContent='PDF export unavailable in this browser: '+(err?.message||'unable to render')+'. Your agenda is unchanged.';}
    }finally{if(btn){btn.disabled=false;btn.innerHTML=original;}}
  };
})();
}

/* roles at a glance */
function agendaPartRoles(){
/* v483: every parsed role and speaker in one compact, editable table near the top of the Agenda editor.
   It edits the same fields as the full editor below, so nothing is duplicated. */
(function(){
 const GROUPS=[
  {key:'lead',title:'Meeting leadership',note:'The trifecta that runs the meeting',roles:[['agendaEditTom','Toastmaster of the Meeting'],['agendaEditTtm','Table Topics Master'],['agendaEditGe','General Evaluator']]},
  {key:'ge',title:'General Evaluator’s team',note:'Reports to the GE',roles:[['agendaEditGrammarian','Grammarian'],['agendaEditAhCounter','Ah Counter'],['agendaEditTimer','Timer'],['agendaEditBallotCounter','Ballot Counter'],['agendaEditTte','Table Topics Evaluator']]},
  {key:'exco',title:'Exco on duty',note:'Appoint an acting officer if they can’t attend',roles:[['agendaEditPresident','President'],['agendaEditSaa','Sergeant at Arms'],['agendaEditClubSupport','Club support']]},
  {key:'support',title:'Supporting roles',note:'Optional',roles:[['agendaEditDocumentation','Documentation'],['agendaEditRegistration','Registration'],['agendaEditGuestGreeter','Guest Greeter']]}];
 const ACTING={agendaEditPresident:['agendaEditActingPresident','agendaActingPresidentEnabled','Acting President'],agendaEditSaa:['agendaEditActingSaa','agendaActingSaaEnabled','Acting SAA']};
 const ROLES=[['agendaEditTom','Toastmaster'],['agendaEditGe','General Evaluator'],['agendaEditTtm','Table Topics Master'],['agendaEditTimer','Timer'],['agendaEditAhCounter','Ah Counter'],['agendaEditGrammarian','Grammarian'],['agendaEditBallotCounter','Ballot Counter'],['agendaEditTte','Table Topics Evaluator'],['agendaEditPresident','President'],['agendaEditActingPresident','Acting President'],['agendaEditSaa','Sergeant at Arms'],['agendaEditActingSaa','Acting SAA'],['agendaEditDocumentation','Documentation'],['agendaEditRegistration','Registration'],['agendaEditGuestGreeter','Guest Greeter']];
 const esc2=v=>String(v||'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
 let dirty=false;
 function anchorFor(panel,groups){
  const rolesDet=groups.closest('details')||[...panel.querySelectorAll('details')].find(d=>/^Meeting roles/.test((d.querySelector('summary')?.textContent||'').trim()));if(rolesDet)return rolesDet; /* v489 */
  const ess=[...panel.querySelectorAll('*')].find(e=>e.children.length===0&&e.textContent.trim()==='Meeting essentials');
  let a=ess||groups;while(a&&a.parentElement&&!a.parentElement.contains(groups))a=a.parentElement;
  if(a&&a.parentElement&&a.parentElement.contains(groups)&&a!==groups&&!a.contains(groups))return a;
  return groups;
 }
 function active(id){const el=document.getElementById(id);if(!el)return false;if(/Acting/.test(id)){const cb=document.getElementById(id==='agendaEditActingPresident'?'agendaActingPresidentEnabled':'agendaActingSaaEnabled');return !!(cb&&cb.checked)||!!el.value.trim();}return true;}
 function build(){
  const panel=document.getElementById('communityPanelAgenda');const groups=panel&&panel.querySelector('.agenda-role-groups-v406');
  if(!groups||!document.getElementById('agendaEditTom')){document.getElementById('v483Glance')?.remove();return;}
  try{window.v489Tidy&&window.v489Tidy();}catch(e){console.warn('v489',e);}
  if(document.getElementById('v483Glance')?.contains(document.activeElement))return;
  let box=document.getElementById('v483Glance');
  if(!box){box=document.createElement('section');box.id='v483Glance';box.className='v483-glance';const a=anchorFor(panel,groups);a.parentNode.insertBefore(box,a);}
  const roles=ROLES.filter(([id])=>active(id)&&!/Acting/.test(id)).map(([id,label])=>({id,label,value:document.getElementById(id).value.trim()}));
  const rows=[...panel.querySelectorAll('.agenda-speaker-edit-row')].filter(r=>r.querySelector('.agenda-sp-name'));
  const OPT=['agendaEditTte','agendaEditDocumentation','agendaEditRegistration','agendaEditGuestGreeter'];const filled=roles.filter(r=>r.value).length,empty=roles.filter(r=>!r.value&&!OPT.includes(r.id));
  const sp=rows.map((r,i)=>{const g=c=>r.querySelector(c)?.value?.trim()||'';return {i,name:g('.agenda-sp-name'),title:g('.agenda-sp-title'),evaluator:g('.agenda-sp-evaluator'),project:[g('.agenda-sp-project-num'),g('.agenda-sp-project-name')].filter(Boolean).join(' · '),time:g('.agenda-sp-time')};});
  box.innerHTML=`<div class="v483-head"><div><span class="v483-eyebrow">Meeting roles</span><strong>${filled} of ${roles.length} roles filled${sp.length?` · ${sp.length} prepared speaker${sp.length===1?'':'s'} below`:''}</strong>${empty.length?`<small>Still empty: ${empty.map(r=>esc2(r.label)).join(', ')}</small>`:'<small>Every role is assigned.</small>'}</div><div class="v483-actions"><span class="v483-dirty" ${dirty?'':'hidden'}>Unsaved changes</span><button type="button" class="btn primary v483-save">Save meeting</button></div></div>
  <div class="v483-groups">${GROUPS.map(g=>`<div class="v483-group v483-g-${g.key}"><div class="v483-group-head"><b>${esc2(g.title)}</b><small>${esc2(g.note)}</small></div><div class="v483-group-grid">${g.roles.filter(([id])=>document.getElementById(id)).map(([id,label])=>{const v=document.getElementById(id).value.trim();const act=ACTING[id];let actHtml='';
   if(act){const on=!!document.getElementById(act[1])?.checked;const av=(document.getElementById(act[0])?.value||'').trim();actHtml=on?`<div class="v483-acting"><span>${esc2(act[2])}</span><input data-target="${act[0]}" value="${esc2(av)}" placeholder="Who is acting?"><button type="button" class="v483-act-off" data-cb="${act[1]}" title="Remove acting officer">×</button></div>`:`<button type="button" class="v483-act-on" data-cb="${act[1]}">+ Appoint acting</button>`;}
   const optional=g.key==='support'||id==='agendaEditTte';
   return `<label class="v483-role ${v?'':(optional?'is-optional':'is-empty')}"><span>${esc2(label)}</span><input data-target="${id}" value="${esc2(v)}" placeholder="${optional?'Optional':'Not in roster · type a name'}">${actHtml}</label>`;}).join('')}</div></div>`).join('')}</div>
  ${sp.length?`<div class="v483-speakers"><div class="v483-sp-head"><span>#</span><span>Speaker</span><span>Speech title</span><span>Evaluator</span><span>Project · time</span></div>${sp.map(s=>`<div class="v483-sp ${s.name&&s.evaluator&&s.title?'':'is-empty'}"><b>${s.i+1}</b><input data-sp="${s.i}" data-field="name" value="${esc2(s.name)}" placeholder="Name"><input data-sp="${s.i}" data-field="title" value="${esc2(s.title)}" placeholder="Speech title"><input data-sp="${s.i}" data-field="evaluator" value="${esc2(s.evaluator)}" placeholder="Evaluator"><small>${esc2([s.project,s.time].filter(Boolean).join(' · ')||'Set in the speaker card below')}</small></div>`).join('')}</div>`:''}
  <p class="v483-note">Edits here update the full editor below. Click <b>Save meeting</b> to keep them.</p>`;
  const push=(el,ev)=>{let target=null;if(el.dataset.target)target=document.getElementById(el.dataset.target);else if(el.dataset.sp){const row=rows[+el.dataset.sp];target=row&&row.querySelector('.agenda-sp-'+el.dataset.field);}
   if(!target)return;target.value=el.value;target.dispatchEvent(new Event(ev,{bubbles:true}));dirty=true;box.querySelector('.v483-dirty').hidden=false;
   const wrap=el.closest('.v483-role,.v483-sp');if(wrap&&el.dataset.target)wrap.classList.toggle('is-empty',!el.value.trim());};
  box.querySelectorAll('input').forEach(i=>{i.addEventListener('input',()=>push(i,'input'));i.addEventListener('change',()=>push(i,'change'));});
  box.querySelectorAll('.v483-act-on,.v483-act-off').forEach(b=>b.onclick=e=>{e.preventDefault();const cb=document.getElementById(b.dataset.cb);if(!cb)return;cb.checked=b.classList.contains('v483-act-on');cb.dispatchEvent(new Event('change',{bubbles:true}));cb.dispatchEvent(new Event('input',{bubbles:true}));if(!cb.checked){const t=document.getElementById(cb.id==='agendaActingPresidentEnabled'?'agendaEditActingPresident':'agendaEditActingSaa');if(t){t.value='';t.dispatchEvent(new Event('input',{bubbles:true}));}}dirty=true;setTimeout(()=>{build();setTimeout(()=>document.querySelector('#v483Glance .v483-acting input')?.focus(),50);},40);});
  box.querySelector('.v483-save').onclick=()=>{try{saveAgendaRecordEditor();dirty=false;}catch(e){hdgAlert('Could not save: '+(e.message||e));}setTimeout(build,60);};
 }
 window.v483BuildRolesGlance=build;
 function init(){AE.rolesSoon=()=>setTimeout(build,30);
  const parse=window.parseAndSaveAgendaRoster;if(typeof parse==='function')window.parseAndSaveAgendaRoster=function(){const r=parse.apply(this,arguments);setTimeout(build,30);return r;};
  document.addEventListener('input',e=>{const t=e.target;if(!t||t.closest('#v483Glance'))return;if((t.id&&/^agendaEdit/.test(t.id))||t.closest?.('.agenda-speaker-edit-row')){const box=document.getElementById('v483Glance');if(!box)return;const m=t.id?box.querySelector(`[data-target="${t.id}"]`):null;if(m){m.value=t.value;m.closest('.v483-role')?.classList.toggle('is-empty',!t.value.trim());}}},true);
  document.addEventListener('change',e=>{if(e.target&&(e.target.id==='agendaActingPresidentEnabled'||e.target.id==='agendaActingSaaEnabled'))setTimeout(build,30);},true);
  setTimeout(build,1600);}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
}

/* meeting setup row */
function agendaPartSetupRow(){
(function(){
 AE.tidyBase=function(){const panel=document.getElementById('communityPanelAgenda');if(!panel)return;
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
}

/* each club's usual meeting order */
function agendaPartClubOrder(){
/* v490: each club runs its meeting in its own order (Option 1/2/3). The order chosen for a meeting is remembered as that club's usual
   order (db.ui.agendaClubFlowV490[clubNumber]) and used for its upcoming meetings that have no explicit choice yet. Past meetings keep their order. */
(function(){
 const MEM=()=>{db.ui=db.ui||{};return db.ui.agendaClubFlowV490=db.ui.agendaClubFlowV490||{};};
 const FLOWS=()=>[AGENDA_FLOW_A,AGENDA_FLOW_B,AGENDA_FLOW_C];
 const today=()=>new Date().toISOString().slice(0,10);
 AE.usualFlow=function(record){
   try{if(record&&!record.agendaFlowChosenV490&&record.clubNumber){const pref=MEM()[String(record.clubNumber)];const d=String(record.meetingDate||'');
     if(pref&&FLOWS().includes(pref)&&(!d||d>=today()))return pref;}}catch(e){}
   return null;};
 AE.flowChosen=function(){
   try{const rec=communityAgendaCurrentRecord();const v=document.getElementById('agendaEditFlow')?.value;if(rec&&rec.clubNumber&&FLOWS().includes(v)){rec.agendaFlowChosenV490=true;rec.agendaFlow=v;MEM()[String(rec.clubNumber)]=v;saveData();}}catch(e){console.warn('v490',e);}
   note();};
 function note(){try{const rec=communityAgendaCurrentRecord();const n=document.querySelector('#communityPanelAgenda .agenda-flow-note-v448');if(!n||!rec)return;
   const pref=MEM()[String(rec.clubNumber||'')];const club=rec.clubName||'this club';
   n.textContent=pref?`Remembered as ${club}’s usual order: new meetings start with it. The printable agenda, slides and TTM tool all follow it.`:`Pick the order ${club} usually uses; it will be remembered for its next meetings. The printable agenda, slides and TTM tool all follow it.`;
   document.querySelectorAll('#communityPanelAgenda .agenda-flow-choice-v448').forEach(b=>{const m=(b.getAttribute('onclick')||'').match(/'([^']+)'/);const isPref=m&&m[1]===pref;let t=b.querySelector('.v490-usual');if(isPref&&!t){t=document.createElement('span');t.className='v490-usual';t.textContent='Club’s usual';b.appendChild(t);}else if(!isPref&&t)t.remove();});}catch(e){}}
 AE.flowNote=note;
 setTimeout(note,2000);
})();
}

/* meeting format choice */
function agendaPartFormat(){
/* v491: "Meeting format" replaces the separate Agenda template / A4 Structure dropdowns. The format (Regular, Education session,
   Installation, Speech marathon) is chosen once; the number of speakers follows the Prepared speakers list automatically, so the
   printed agenda always lists every speaker. Education adds presenter / title fields; a speech marathon hides Table Topics fields. */
(function(){
 const $=id=>document.getElementById(id);
 const FORMATS=[['regular','Regular'],['edu','Education session'],['installation','Installation'],['marathon','Speech marathon']];
 const fmtOf=k=>/^edu/.test(k)?'edu':k==='installation'?'installation':k==='marathon'?'marathon':'regular';
 const speakerCount=()=>[...document.querySelectorAll('#communityPanelAgenda .agenda-speaker-edit-row .agenda-sp-name')].filter(i=>i.value.trim()).length;
 function keyFor(fmt,n){if(fmt==='marathon')return 'marathon';if(fmt==='installation')return 'installation';if(fmt==='edu')return n>=3?'edu3':'edu2';return 'regular'+Math.min(5,Math.max(1,n||1));}
 function current(){return agendaTemplateKey($('agendaEditTemplate')?.value||'regular4');}
 function setKey(key,persist){const a=$('agendaEditTemplate'),b=$('agendaPreviewTemplateSelect');if(a)a.value=key;if(b)b.value=key;const rec=communityAgendaCurrentRecord();
  if(rec){rec.template=key;if(persist){try{agendaTemplatePrefs()[normalized(rec.clubNumber)]=key;}catch(e){}}}}
 function summary(){const box=$('v491Format');if(!box)return;const key=current(),fmt=fmtOf(key),n=speakerCount(),cfg=AGENDA_TEMPLATES[key]||{};const slots=cfg.speakerSlots||n;
  box.querySelectorAll('.v491-seg button').forEach(b=>b.classList.toggle('active',b.dataset.f===fmt));
  const sum=box.querySelector('.v491-sum');let msg=`Agenda: <b>${cfg.label||key}</b> · ${n} prepared speaker${n===1?'':'s'} filled in below.`;let warn=false;
  if(fmt==='regular'&&n>5){msg+=` <b>Regular agendas list up to 5 speakers</b>: switch to Speech marathon for more.`;warn=true;}
  else if((fmt==='edu'&&n>3)||(fmt==='installation'&&n>2)){msg+=` <b>This format lists ${slots} speakers</b>; the rest won’t be printed.`;warn=true;}
  else if(fmt==='marathon')msg+=' No Table Topics in a speech marathon.';
  sum.innerHTML=msg;sum.classList.toggle('warn',warn);
  /* format-dependent parts of the form */
  const edu=$('v491Edu');if(edu)edu.classList.toggle('v491-off',fmt!=='edu');
  const mar=fmt==='marathon';
  document.querySelectorAll('#communityPanelAgenda .agenda-topics-count-v402').forEach(e=>e.classList.toggle('v491-off',mar));
  document.querySelectorAll('#v483Glance input[data-target="agendaEditTtm"],#v483Glance input[data-target="agendaEditTte"]').forEach(i=>i.closest('.v483-role')?.classList.toggle('v491-off',mar));
  const note=$('v491StructureNote');if(note)note.querySelector('b').textContent=cfg.label||key;}
 function auto(){const key=current(),fmt=fmtOf(key);if(fmt==='regular'||fmt==='edu'){const k=keyFor(fmt,speakerCount());if(k!==key)setKey(k,false);}summary();}
 function build(){const panel=$('communityPanelAgenda');const sel=$('agendaEditTemplate');if(!panel||!sel)return;
   AE.tidyBase?.(); /* the setup row must be in place before the format's own rows are added to it */
  const cell=sel.closest('.field');if(cell&&!$('v491Format')){sel.style.display='none';const lab=cell.querySelector('label');if(lab)lab.textContent='Meeting format';cell.id='v491Format';cell.classList.add('v491-format');
   const seg=document.createElement('div');seg.className='v491-seg';seg.innerHTML=FORMATS.map(([f,l])=>`<button type="button" data-f="${f}">${l}</button>`).join('');cell.appendChild(seg);
   const sm=document.createElement('small');sm.className='v491-sum';cell.appendChild(sm);
   seg.querySelectorAll('button').forEach(b=>b.onclick=()=>{const k=keyFor(b.dataset.f,speakerCount());setKey(k,true);try{saveAgendaRecordEditor();}catch(e){console.warn(e);}setTimeout(()=>{build();summary();},80);});
   /* education session fields, shown only for the Education format */
   const row=cell.closest('.agenda-secondary-grid-v308');if(row&&!$('v491Edu')){const e=document.createElement('div');e.id='v491Edu';e.className='v491-edu v491-off';
    e.innerHTML='<p>Education session</p><div class="field"><label>Presenter</label><input id="v491EduSpeaker" placeholder="Who presents the education session?"></div><div class="field"><label>Session title</label><input id="v491EduTitle" placeholder="e.g. Using vocal variety"></div>';
    const tog=row.querySelector('.agenda-prefix-toggle');row.insertBefore(e,tog||null);}}
  {const grid=panel.querySelector('.agenda-secondary-grid-v308'),plan=panel.querySelector('.agenda-integrated-planning-v403');if(grid&&plan&&grid.parentNode===plan.parentNode&&!grid.dataset.v491){grid.dataset.v491='1';plan.parentNode.insertBefore(grid,plan);const h=$('agendaFlowDurationHint');if(h)plan.appendChild(h);}}
  const rec=communityAgendaCurrentRecord();const es=$('v491EduSpeaker'),et=$('v491EduTitle');
  if(rec&&es&&document.activeElement!==es)es.value=rec.education?.speaker||'';if(rec&&et&&document.activeElement!==et)et.value=rec.education?.title||'';
  /* A4 section: Structure becomes a read-only line linked to the form */
  const ps=$('agendaPreviewTemplateSelect');if(ps&&!$('v491StructureNote')){ps.style.display='none';const f=ps.closest('.field');const lab=f&&f.querySelector('label');if(lab)lab.textContent='Format';
   const n=document.createElement('div');n.id='v491StructureNote';n.className='v491-structure-note';n.innerHTML='<b></b><small>Follows Meeting format and the speakers list · <a>change</a></small>';f.appendChild(n);
   n.querySelector('a').onclick=()=>{$('v491Format')?.scrollIntoView({behavior:'smooth',block:'center'});};}
  auto();}
 /* keep the format in step with the form */
 AE.formatRows=()=>setTimeout(auto,60);
 AE.formatRecord=()=>setTimeout(build,60);
 AE.formatSave=function(save){try{auto();}catch(e){}const r=save();
   try{const rec=communityAgendaCurrentRecord();const sp=($('v491EduSpeaker')?.value||'').trim(),ti=($('v491EduTitle')?.value||'').trim();
    if(rec&&fmtOf(rec.template)==='edu'&&(sp||ti||rec.education)){rec.education=Object.assign({},rec.education||{},{speaker:sp,title:ti});saveData();}}catch(e){console.warn('v491 edu',e);}
   setTimeout(build,80);return r;};
 document.addEventListener('input',e=>{if(e.target&&e.target.classList&&e.target.classList.contains('agenda-sp-name'))auto();},true);
 AE.tidyFormat=()=>{try{build();}catch(e){console.warn('v491',e);}};
 setTimeout(()=>{try{build();}catch(e){}},2200);
})();
}

/* Table Topics: numbered choices instead of pictures */
function agendaPartTopicsNumbers(){
const board=r=>{try{return agendaMeetingToolData(r,true).tableTopicsBoard;}catch(_){return null;}};
 AE.topicsNumbers=function(record){try{const grid=document.getElementById('agendaTableTopicsGrid');if(!grid||!record)return;const b=board(record);if(!b)return;const mode=b.mode==='numbers'?'numbers':'pictures';
   let bar=document.getElementById('v518TTMode');if(!bar){bar=document.createElement('div');bar.id='v518TTMode';grid.parentNode.insertBefore(bar,grid);bar.addEventListener('click',ev=>{const btn=ev.target.closest('[data-m]');if(!btn)return;const rec=communityAgendaCurrentRecord();const bb=board(rec);if(!bb)return;bb.mode=btn.dataset.m;try{saveData();}catch(_){}renderAgendaTableTopicsTool(rec);try{renderAgendaPresentationPrototype(rec,true);}catch(_){}});}
   bar.innerHTML=`<span>Choices</span><button type="button" data-m="pictures" class="${mode==='pictures'?'on':''}">Pictures</button><button type="button" data-m="numbers" class="${mode==='numbers'?'on':''}">Numbers</button><small>${mode==='numbers'?'Speakers pick a number. Typing a question under a number is optional; each typed question gets its own slide.':'Speakers pick a picture. Add a picture (and optionally a prompt) to each tile.'}</small>`;
   if(mode==='numbers')grid.querySelectorAll('.agenda-topic-tile').forEach((tile,i)=>{const lab=tile.querySelector('.agenda-topic-image');if(lab){lab.removeAttribute('for');lab.innerHTML=`<div class="v518-num">${i+1}</div>`;}const f=tile.querySelector('input[type=file]');if(f)f.style.display='none';const ta=tile.querySelector('textarea,input[type=text]');if(ta)ta.placeholder='Question for number '+(i+1)+' (optional)';});}catch(e){console.warn('v518',e);}};

}

/* everyday names for officers */
function agendaPartShortNames(){
/* v519: Exco on duty shows the member's everyday name ("Koko", "Budi") instead of the full official name, using the app's own
   display-name lookup. Only full official names are shortened; anything typed by hand stays as typed. */
(function(){
 const IDS=['agendaEditPresident','agendaEditSaa','agendaEditActingPresident','agendaEditActingSaa'];
 function shorten(){let rec=null;try{rec=communityAgendaCurrentRecord();}catch(_){}if(!rec)return false;let ch=false;
  IDS.forEach(id=>{const i=document.getElementById(id);if(!i||document.activeElement===i)return;const v=String(i.value||'').trim();if(!v||v.split(/\s+/).length<2)return;let sh='';try{sh=agendaPresentationPerson(v,rec)||'';}catch(_){}
   if(sh&&sh!==v&&v.toLowerCase().includes(sh.toLowerCase())){i.value=sh;ch=true;}});return ch;}
 AE.tidyShorten=()=>{try{shorten();}catch(_){}};
 AE.shortAfterRecord=()=>{try{if(shorten())v489Tidy();}catch(_){}};
})();
}

/* Table Topics wording follows pictures or numbers */
function agendaPartTopicsLabels(){
/* v521: TTM tool wording follows the Pictures / Numbers choice. */
(function(){
 const MAP={pictures:{'TABLE TOPICS · PICTURE BOARD':'TABLE TOPICS · PICTURE BOARD','Visual prompt board':'Visual prompt board','Pictures':'Pictures'},
  numbers:{'TABLE TOPICS · PICTURE BOARD':'TABLE TOPICS · NUMBER BOARD','Visual prompt board':'Numbered prompt board','Pictures':'Numbers'}};
 const DESC={pictures:null,numbers:'Speakers pick a number from 8–10. Typing a question under a number is optional; each typed question becomes its own prompt slide.'};
 const TIP={pictures:null,numbers:'Tip: click a number during presentation mode to jump to its question.'};
 function relabel(mode){const grid=document.getElementById('agendaTableTopicsGrid');if(!grid)return;const card=grid.closest('.agenda-table-topics-tool');if(!card)return;
  const mode2=mode==='numbers'?'numbers':'pictures';
  card.querySelectorAll('span,strong,small').forEach(el=>{if(grid.contains(el)||el.closest('#v518TTMode')||el.children.length)return;
   if(!el.dataset.v521)el.dataset.v521=el.textContent.trim();const orig=el.dataset.v521;
   if(MAP.numbers[orig]!=null)el.textContent=MAP[mode2][orig];
   else if(/^Build a playful homepage/i.test(orig))el.textContent=mode2==='numbers'?DESC.numbers:orig;
   else if(/^Tip: click a picture/i.test(orig))el.textContent=mode2==='numbers'?TIP.numbers:orig;});
  const intro=[...document.querySelectorAll('#communityPanelTtm p, #communityPanelTtm small, #communityPanelTtm span, #communityPanelTtm div.small')].find(e=>!e.children.length&&/^Create your (picture|Table Topics) prompts/i.test(e.textContent.trim()));
  if(intro){if(!intro.dataset.v521)intro.dataset.v521=intro.textContent;intro.textContent=mode2==='numbers'?intro.dataset.v521.replace(/picture prompts/i,'Table Topics prompts'):intro.dataset.v521;}}
 AE.topicsLabels=function(record){try{let mode='pictures';try{mode=(agendaMeetingToolData(record,true).tableTopicsBoard||{}).mode||'pictures';}catch(_){}relabel(record?mode:'pictures');}catch(e){console.warn('v521',e);}};
})();
}

/* education session length */
function agendaPartDuration(){
/* v522: education session length next to the title (saved to record.education.time; the agenda already times the session from it) */
(function(){
 const $=id=>document.getElementById(id);
 function ensure(){const box=$('v491Edu');if(!box)return null;let w=$('v522EduTimeWrap');
  if(!w){w=document.createElement('div');w.id='v522EduTimeWrap';w.className='field';w.innerHTML='<label>Duration</label><input id="v522EduTime" list="v522EduTimes" placeholder="15 mins"><datalist id="v522EduTimes"><option value="10 mins"><option value="15 mins"><option value="20 mins"><option value="20-30 mins"><option value="30 mins"></datalist>';box.appendChild(w);
   w.querySelector('input').addEventListener('change',()=>{try{saveAgendaRecordEditor();}catch(e){console.warn(e);}});}
  return w;}
 function fill(){const w=ensure();if(!w)return;const i=$('v522EduTime');if(document.activeElement===i)return;let rec=null;try{rec=communityAgendaCurrentRecord();}catch(_){}i.value=(rec&&rec.education&&rec.education.time)||'';}
 AE.tidyDuration=()=>{try{fill();}catch(_){}};
 AE.durationSave=function(save){const t=($('v522EduTime')||{}).value;const r=save();
  try{const rec=communityAgendaCurrentRecord();if(rec&&t!=null){const v=String(t).trim();if(v||(rec.education&&rec.education.time)){rec.education=Object.assign({},rec.education||{},{time:v});saveData();}}}catch(e){console.warn('v522',e);}return r;};
})();
}

/* Surabaya (STC) designs and their exco contacts */
function agendaPartStc(){
/* v524: STC agenda restyled on the club's real agenda. Exco contacts (WhatsApp / Instagram / email) are kept per club in
   db.database.excoContactsV524[clubNumber] and matched to the current officers by name; missing details are simply hidden. */
(function(){
 const STORE=()=>{db.database=db.database||{};return db.database.excoContactsV524=db.database.excoContactsV524||{};};
 const nk=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/['’`]/g,'').replace(/,\s*(dtm|tm)\b.*$/,'').replace(/[^a-z\s]/g,' ').replace(/\s+/g,' ').trim();
/*@@lift:stcSeed@@*/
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
 AE.stcContacts=()=>{try{renderEditor();}catch(_){}};
 document.addEventListener('DOMContentLoaded',()=>setTimeout(()=>{try{renderEditor();}catch(_){}},800));
})();
}

/* new meetings start with officers' everyday names */
function agendaPartShortRoles(){
/* v525: new meetings start with the officers' everyday names (SAA / President), not the full official names from the exco list. */
(function(){
 AE.shortRoles=function(d,club){try{if(d&&d.roles){['saa','president'].forEach(k=>{const v=d.roles[k];if(v){const sh=agendaMeetingPersonName(v,{clubNumber:club&&club.number})||'';if(sh&&sh!==v&&!/^(DTM|TM)\s/.test(sh))d.roles[k]=sh;}});}}catch(_){}return d;};
})();
}

/* a near-miss full name still gets the member's nickname */
function agendaPartNickname(){
/* v525: when a full name doesn't match the roster exactly ("Kadek Example Koko Putra", missing first name, etc.),
   look for one clear match in the same club by shared name words and use that member's tagged nickname. Nothing changes when
   the member has no nickname, when several members match, or for short hand-typed names. */
(function(){
 const tok=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z\s]/g,' ').split(/\s+/).filter(w=>w.length>1);
 function fuzzy(raw,club){const t=tok(raw);if(t.length<3)return null;const c=normalized(club||'');
  const cands=(db.memberRecords||[]).filter(m=>(!c||normalized(m.clubNumber)===c)&&(m.nickname||(m.nicknames||[])[0]));
  let best=null,bs=0,tie=false;cands.forEach(m=>{const mt=tok(m.name);const common=t.filter(x=>mt.includes(x)).length;const sc=common/Math.max(t.length,1);
   if(common>=3&&sc>=0.6){if(sc>bs){bs=sc;best=m;tie=false;}else if(sc===bs&&best&&best.key!==m.key)tie=true;}});
  return tie?null:best;}
 window.agendaFuzzyMemberV525=fuzzy;
 AE.nickname=function(out,value,record){try{
   const raw=agendaPrintValue(value);if(!raw||normalized(out)!==normalized(agendaCleanInformalName(raw)))return out;
   if(resolveMemberIdentity(raw,record?.clubNumber||''))return out;
   const m=fuzzy(agendaCleanInformalName(raw),record?.clubNumber||'');if(!m)return out;
   const nick=m.nickname||m.nicknames[0];const cred=record?.useTmPrefix?`${memberIsDTM(m)?'DTM':'TM'} `:'';return `${cred}${nick}`;
  }catch(_){return out;}};
})();
}

/* project numbering as clubs write it */
function agendaPartNumbering(){
/* v534: project numbering as clubs write it.
   - Level 3, 4 and 5: P1 is the pathway's own required project; P2, P3, P4 … are electives (L3P2 = Elective 1, L3P3 = Elective 2, L4P2 = Elective 1 …).
   - "Reflect on Your Path" is the final project of every path: shown as "L5 Final" (10 - 12 minutes) whatever number the roster gives it.
   - An elective named in the roster keeps the club's number ("L3P3 Inspire Your Audience"), so the form no longer flags it as a code conflict.
   Applied in the shared catalogue lookup, so the WhatsApp parser, the speaker form and saved agendas behave the same. */
(function(){
 const base=agendaCatalogLookup;
 const REFLECT=/\breflect(?:ion)?\b(?:\s+on\s+(?:your|my|the)\s+path(?:way)?)?|\bfinal\s+(?:project|speech)\b|\bpath(?:way)?\s+completion\b/i;
 const FINAL=()=>({...pathwayProject('L5P2','Reflect on Your Path','10 - 12 minutes',{level:5,min:10,max:12}),code:'L5 Final',type:'final',note:''});
 AE.clubCatalog=function(pathway,projectNum,projectName){
  const name=String(projectName||'').trim(),code=standardProjectKey(projectNum);
  if((name&&REFLECT.test(name))||code==='L5FINAL')return FINAL();
  const m=code.match(/^L([345])P(\d{1,2})$/);
  if(m&&+m[2]>=2){const level=+m[1],slot=+m[2]-1,clubCode=`L${level}P${m[2]}`;
   if(!name||/^elective\s*\d*$/i.test(name)||/^\d+$/.test(name))return {...pathwayProject(clubCode,`Elective ${slot}`,'',{level,timeVerified:false}),type:'elective',timeVerified:false,note:''};
   const hit=base.call(this,pathway,'',name);
   if(hit&&(hit.type==='elective'||/E\d/i.test(hit.code)))return {...hit,code:clubCode};
   if(hit)return hit;
   return {...pathwayProject(clubCode,name,'',{level,timeVerified:false}),type:'elective',timeVerified:false,note:''};}
  return base.apply(this,arguments);};
 /* the form's code-conflict check: the final project and club-numbered electives are not conflicts */
 const std=agendaProjectFields;
 AE.clubFields=function(projectNum,projectName,time,pathway){
  let e=null;try{e=projectCatalogEntry(pathway||'',projectNum,projectName);}catch(_){}
  /* v535: L1P4, L1P4a and L1P4b are the same project (Evaluation and Feedback, two speeches) — never a code/title conflict */
  const gk=standardProjectKey(projectNum);
  if(/^L1P4[AB]?$/.test(gk)&&e&&/^L1P4[AB]?$/i.test(standardProjectKey(e.code))&&standardProjectKey(e.code)!==gk){
   const pick=/^L1P4[AB]$/.test(gk)?projectCatalogEntry(pathway||'',gk.replace(/[AB]$/,c=>c.toLowerCase()),''):e;
   return {projectNum:pick.code,projectName:pick.name,time:pick.time||String(time||'').trim(),projectType:pick.type||'required',projectNote:pick.note||'',timerReference:pick.timerReference||''};}
  if(e&&(e.code==='L5 Final'||(e.type==='elective'&&/^L[345]P\d+$/.test(e.code)&&standardProjectKey(e.code)===standardProjectKey(projectNum))))
   return {projectNum:e.code,projectName:e.name,time:e.timeVerified===false?String(time||'').trim():(e.time||String(time||'').trim()),projectType:e.type||'',projectNote:'',timerReference:e.timerReference||''};
  return std.apply(this,arguments);};
})();
}

/* projects with two or more speeches */
function agendaPartSpeechParts(){
/* v536: projects with two (or more) speeches/parts — e.g. L4P1 The Power of Humor in an Impromptu Speech, L5P1 Develop Your Vision,
   L5P1 High Performance Leadership, L5P1 Team Building, L3E5 Deliver Social Speeches. A member may deliver just one part at a meeting.
   - Default: one speech. When both speeches have the same length the timer shows that length ("5 - 7 minutes"), not "each (2 speeches)".
   - A part can be named: "(Speech 2)", "(2nd speech)", "(Post-event speech)", or "(Both speeches)" for the whole project at once (times added up).
   - "Total activity" projects (Managing a Difficult Audience, Leading in Difficult Situations) stay one block. */
(function(){
 const base=function(){return AE.clubCatalog.apply(this,arguments);};
 const ORD=[/\b(?:1st|first|one|part\s*1|speech\s*1|#\s*1)\b/i,/\b(?:2nd|second|two|part\s*2|speech\s*2|#\s*2)\b/i,/\b(?:3rd|third|part\s*3|speech\s*3|#\s*3)\b/i];
 const BOTH=/\b(?:both|all)\s*(?:speech(?:es)?|parts?)?\b|\b2\s*speeches\b/i;
 const range=t=>{const m=String(t||'').match(/(\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)/);return m?[+m[1],+m[2]]:null;};
 function parts(e){if(!e||!Array.isArray(e.segments)||e.segments.length<2)return null;if(/total/i.test(e.timerReference||'')||/total/i.test(e.time||''))return null;
  const segs=e.segments.filter(x=>x&&x.label&&range(x.time));return segs.length>=2?segs:null;}
 const norm=v=>String(v||'').toLowerCase().replace(/[^a-z0-9]/g,'');
 function bothTime(segs){const r=segs.map(x=>range(x.time));const a=r.reduce((s,x)=>s+x[0],0),b=r.reduce((s,x)=>s+x[1],0);return `${a} - ${b} minutes (${segs.length} speeches)`;}
 function withPart(e,segs,which){
  if(which==='both')return {...e,name:`${e.name} (Both speeches)`,time:bothTime(segs),part:'both',partsV536:segs};
  const seg=segs[which];return {...e,name:`${e.name} (${seg.label})`,time:seg.time,part:which,partsV536:segs};}
 /* timings checked against TI's "Navigator and Pathways Project Descriptions" */
 const MPS=[{label:'Plan report',time:'2 - 3 minutes'},{label:'Plan speech',time:'5 - 7 minutes'},{label:'Reflection speech',time:'5 - 7 minutes'}];
 const FIX={
  reachingconsensus:{time:'22 - 23 minutes (consensus activity) OR 5 - 7 minutes (speech)',segments:[{label:'Consensus activity + closing',time:'22 - 23 minutes'},{label:'Speech option',time:'5 - 7 minutes'}],altV536:true,timeVerified:true},
  improvementthroughpositivecoaching:{time:'5 - 7 minutes',timeVerified:true},
  managesuccessfulevents:{time:'5 - 7 minutes',timeVerified:true},
  manageprojectssuccessfully:{time:'2 - 3 minutes (plan report) or 5 - 7 minutes (plan speech); 5 - 7 minutes (reflection speech)',segments:MPS,timeVerified:true},
  createapodcast:{time:'7 - 13 minutes (2 - 3 min introduction + 5 - 10 min podcast)',segments:[],timerReference:'total activity'},
  focusonthepositive:{altV536:true}};
 const fix=e=>{if(!e)return e;const f=FIX[String(e.name||'').toLowerCase().replace(/[^a-z0-9]/g,'')];return f?{...e,...f}:e;};
 const base0=base;
 AE.partCatalog=function(pathway,projectNum,projectName){
  const name=String(projectName||'').trim();
  let e=fix(base0.apply(this,arguments));
  /* names carrying a part: strip it, look the project up again, then apply the part */
  const sfx=name.match(/\s*\(([^)]*)\)\s*$/);let core=name,partTxt='';
  if(sfx){core=name.slice(0,sfx.index).trim();partTxt=sfx[1];}
  else{const any=name.match(/\b(?:1st|2nd|3rd|first|second|third|both|speech\s*\d|part\s*\d)\b.*$/i);if(any){partTxt=any[0];core=name.slice(0,any.index).replace(/[-–·:,\s]+$/,'').trim();}}
  if(partTxt){const e2=fix(base0.call(this,pathway,projectNum,core));if(e2&&parts(e2))e=e2;}
  const segs=parts(e);if(!segs)return e;
  if(partTxt){
   if(BOTH.test(partTxt)&&!e.altV536)return withPart(e,segs,'both');
   const byLabel=segs.findIndex(x=>norm(x.label)===norm(partTxt)||norm(partTxt).includes(norm(x.label)));if(byLabel>=0)return withPart(e,segs,byLabel);
   const byOrd=ORD.findIndex(r=>r.test(partTxt));if(byOrd>=0&&byOrd<segs.length)return withPart(e,segs,byOrd);}
  /* no part named: one speech. Same-length parts -> that length; different parts keep the catalogue wording */
  const r0=range(segs[0].time);if(segs.every(x=>{const r=range(x.time);return r[0]===r0[0]&&r[1]===r0[1];}))return {...e,time:segs[0].time.replace(/\s*\(.*$/,''),partsV536:segs,part:''};
  /* parts of different lengths and none chosen: budget the longest part (the form lets you pick the one delivered) */
  const longest=segs.slice().sort((a,b)=>range(b.time)[1]-range(a.time)[1])[0];
  return {...e,time:longest.time.replace(/\s*\(.*$/,''),partsV536:segs,part:''};};
 window.projectPartsV536=e=>parts(e);
 /* speaker form: part buttons under the project */
 function decorate(row){if(!row)return;const host=row.querySelector('.agenda-mini-project');if(!host)return;
  const path=canonicalPathwayName(row.querySelector('.agenda-sp-pathway')?.value||'');const code=row.querySelector('.agenda-sp-project-num')?.value||'';
  const nameEl=row.querySelector('.agenda-sp-project-name'),timeEl=row.querySelector('.agenda-sp-time');
  let e=null;try{e=projectCatalogEntry(path,code,nameEl?.value||'');}catch(_){}
  let box=host.querySelector('.agenda-part-v536');const segs=e&&e.partsV536;
  if(!segs){if(box)box.remove();return;}
  const baseName=String(e.name).replace(/\s*\([^)]*\)\s*$/,'');
  const opts=[...segs.map((x,i)=>({k:String(i),label:x.label,time:x.time})),...(e.altV536?[]:[{k:'both',label:'Both',time:bothTime(segs)}])];
  const cur=e.part===''?'':String(e.part);
  if(!box){box=document.createElement('div');box.className='agenda-part-v536';host.appendChild(box);}
  box.innerHTML=`<span>Delivering</span>${opts.map(o=>`<button type="button" data-k="${o.k}" class="${cur===o.k?'on':''}" title="${esc(o.time)}">${esc(o.label)}<small>${esc(String(o.time).replace(/\s*minutes?.*$/,' min'))}</small></button>`).join('')}`;
  box.onclick=ev=>{const b=ev.target.closest('button[data-k]');if(!b)return;const k=b.dataset.k;
   const label=k==='both'?'Both speeches':segs[+k].label;const t=k==='both'?bothTime(segs):segs[+k].time;
   const off=b.classList.contains('on');
   if(nameEl)nameEl.value=off?baseName:`${baseName} (${label})`;if(timeEl)timeEl.value=off?'':t;
   try{window.updateAgendaProjectSummary&&updateAgendaProjectSummary(row);}catch(_){}decorate(row);
   try{nameEl&&nameEl.dispatchEvent(new Event('change',{bubbles:true}));}catch(_){}};}
 window.decorateProjectPartsV536=decorate;
 AE.partButtons=row=>{try{decorate(row);}catch(_){}};
 const sweep=()=>document.querySelectorAll('.agenda-speaker-edit-row').forEach(r=>{try{decorate(r);}catch(_){}});
 AE.partsAfterRecord=()=>setTimeout(sweep,0);
 AE.tidyParts=()=>{try{sweep();}catch(_){}};
})();
}

/* leave the tiles alone while a question is typed */
function agendaPartTopicsTyping(){
/* v537: each keystroke in a Table Topics question saves, and a save redraws the Community page about a second later —
   which replaced the TTM tiles and dropped the cursor, so only the first letters landed. While a question box is being
   typed in, the tiles are left alone (the text is already saved); the next redraw after you leave the box refreshes them. */
(function(){
 AE.topicsTyping=function(record){
  const a=document.activeElement,grid=document.getElementById('agendaTableTopicsGrid');
  if(a&&grid&&grid.contains(a)&&/^(INPUT|TEXTAREA)$/.test(a.tagName)&&a.type!=='file'){
   const cur=(()=>{try{return communityAgendaCurrentRecord();}catch(_){return null;}})();
   if(!record||!cur||record.id===cur.id){
    if(!a.dataset.v537){a.dataset.v537='1';a.addEventListener('blur',()=>{setTimeout(()=>{if(grid.contains(document.activeElement))return;try{window.renderAgendaTableTopicsTool(communityAgendaCurrentRecord());}catch(_){}},50);},{once:true});}
    return true;}}
  return false;};
})();
}

/* save a typed question once typing stops */
function agendaPartTopicsSave(){
(function(){
let pending=false,timer=null;
function flush(){clearTimeout(timer);timer=null;if(!pending)return;db.updated=new Date().toISOString();if(persistLocalState()!==false)pending=false;}
window.agendaTopicPromptChanged=function(index,value){const record=communityAgendaCurrentRecord();if(!record||!Number.isInteger(index)||index<0||index>=10)return;const board=agendaMeetingToolData(record,true).tableTopicsBoard;const prompt=String(value||'');board.items[index]=board.items[index]||{image:'',prompt:''};if(board.items[index].prompt===prompt)return;board.items[index].prompt=prompt;pending=true;clearTimeout(timer);timer=setTimeout(flush,5000);};
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')flush();});window.addEventListener('pagehide',flush);
})();
}

/* education title shortcuts */
function agendaPartEducationPicker(){
(function(){
 function install(){const box=document.getElementById('v491Edu');if(!box||document.getElementById('v585EduPicker'))return;
  const wrap=document.createElement('div');wrap.id='v585EduPicker';wrap.style.cssText='grid-column:1/-1;display:flex;gap:12px;flex-wrap:wrap;align-items:end;padding:12px 0';
  function field(label){const l=document.createElement('label');l.style.cssText='display:flex;flex-direction:column;gap:6px;min-width:180px;flex:1';l.append(label);const s=document.createElement('select');s.style.cssText='padding:10px;width:100%';l.appendChild(s);wrap.appendChild(l);return s;}
  const level=field('Pathways level'),title=field('Optional TI presentation shortcut');
  for(const n of [3,4,5]){const o=document.createElement('option');o.value=n;o.textContent='Level '+n;level.appendChild(o);}
  const note=document.createElement('small');note.style.cssText='flex-basis:100%;color:#BDD3F5';wrap.appendChild(note);
  function fill(){const previous=title.value;title.replaceChildren();const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='Custom topic — type title and duration above';title.appendChild(placeholder);
   for(const group of window.educationSeriesReferenceV589.levels[level.value]||[]){for(const name of group.titles){const o=document.createElement('option');o.value=name;o.textContent=group.series+' — '+name;title.appendChild(o);}}
   if([...title.options].some(o=>o.value===previous))title.value=previous;
   note.textContent=level.value==='3'?'Level 3: one Successful Club Series presentation.':level.value==='4'?'Level 4: one Successful Club Series and one Better Speaker Series presentation.':'Level 5: one Successful Club Series and one Leadership Excellence Series presentation.';
  }
  level.onchange=fill;
  title.onchange=()=>{if(!title.value)return;const record=communityAgendaCurrentRecord();if(!record)return;
   const group=window.educationSeriesReferenceV589.levels[level.value].find(g=>g.titles.includes(title.value));if(!group)return;const entry={title:title.value,level:Number(level.value),series:group.series,durationMinutes:title.value==='Moments of Truth'?{min:60,max:90}:{min:10,max:15}};
   const duration=entry.durationMinutes.min+'-'+entry.durationMinutes.max+' mins';
   const input=document.getElementById('v491EduTitle'),time=document.getElementById('v522EduTime');if(input)input.value=entry.title;if(time)time.value=duration;
   record.education=record.education||{};Object.assign(record.education,{title:entry.title,time:duration,educationSeries:{title:entry.title,series:entry.series,level:entry.level}});
   saveAgendaRecordEditor();
   const current=communityAgendaCurrentRecord();if(current){renderAgendaPresentationPrototype(current,true);renderAgendaMeetingTools(current);}
  };
  const help=document.createElement('small');help.textContent='Optional: choose a TI title to prefill the fields, or enter any custom topic and duration above. You can edit either field after choosing.';help.style.cssText='flex-basis:100%;color:#BDD3F5';wrap.appendChild(help);box.appendChild(wrap);fill();
 }
 AE.educationPicker=install;
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
}

/* a custom education title is not filed under a series */
function agendaPartCustomEducation(){
(function(){
 AE.customEducation=function(save){const result=save();const record=communityAgendaCurrentRecord();if(record?.education){const e=record.education;const norm=v=>String(v||'').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/^the/,'').replace(/foryourclub$/,'');const found=(db.database?.educationSeriesCatalogueV584||[]).find(x=>norm(x.title)===norm(e.title));if(!found&&e.educationSeries){delete e.educationSeries;persistLocalState();}}return result;};
})();
}

/* keep a typed speaker timing at once */
function agendaPartTimingSave(){
 // Persist the whole visible speaker row on input without replacing the editor or losing focus.
 // A new row's name/title must be included when its manual timing is first entered.
 function saveSpeakerTiming(event){
  const input=event.target;const pickedProject=event.type==='change' && input?.matches?.('.agenda-sp-project-num');
  if(!pickedProject && (!input?.matches?.('.agenda-sp-time')||input.readOnly))return;
  const row=input.closest('.agenda-speaker-edit-row');if(!row?.closest('#agendaSpeakerEditor'))return;
  const record=communityAgendaCurrentRecord();if(!record)return;
  if(pickedProject){
    const index=Number(row.dataset.speakerIndex);
    if(!Number.isInteger(index)||!record.speakers?.[index])return;
    Object.assign(record.speakers[index],agendaReadSpeakerEditor([row])[0]);
  }else{
    const speakers=agendaReadSpeakerEditor();
    record.speakers=speakers.map((s,i)=>Object.assign({},record.speakers?.[i]||{},s));
  }
  db.updated=new Date().toISOString();
  if(persistLocalState()===false)return;
  updateAgendaProjectSummary(row);
  syncAgendaPresentationResults(record);
 }
 document.addEventListener('input',saveSpeakerTiming);
 document.addEventListener('change',saveSpeakerTiming);

}

/* the roster importer card */
function agendaPartImporter(){
/* v724: step strip, "Import & review" and the "No roster yet?" button state. Parsing is unchanged. */
(function(){
'use strict';
const $id=i=>document.getElementById(i);
let imported='';
function record(){try{return communityAgendaCurrentRecord();}catch(_){return null;}}
function sync(){
 const strip=document.querySelector('#communityPanelAgenda .v724-strip');if(!strip)return;
 const r=record();
 const step=!r?0:(generatedMeetingsV725.has(r.id)?2:1);
 strip.querySelectorAll('.agenda-workflow-step').forEach((el,i)=>{el.classList.toggle('is-on',i===step);if(i===step)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');});
 const club=$id('agendaImportClub'),btn=$id('v724New'),cap=$id('v724NewCap');
 if(!btn)return;
 const has=!!(club&&club.value);
 btn.disabled=!has;
 const text=has?"Start from the club's next meeting, Exco and venue, then fill in the rest.":'Pick a club above, then start from its schedule and fill the meeting in.';
 if(cap.textContent!==text)cap.textContent=text;
}
const done=()=>{const s=$id('agendaImportStatus');return !!s&&(s.classList.contains('v724-result')||s.classList.contains('success'));};
window.hdgV724Import=function(){
 const area=$id('agendaRosterPaste');if(!area)return;
 /* A pasted roster is already imported: don't parse it again over any edits made since. */
 if(!area.value.trim()||area.value!==imported||!done())parseAndSaveAgendaRoster();
 if(area.value.trim()&&done()){const ed=$id('agendaRecordEditorDisclosure');if(ed){ed.open=true;ed.scrollIntoView({behavior:'smooth',block:'start'});}}
};
function start(){
 const parse=window.parseAndSaveAgendaRoster;
 if(typeof parse==='function')window.parseAndSaveAgendaRoster=function(){const r=parse.apply(this,arguments);try{const a=$id('agendaRosterPaste');imported=a&&done()?a.value:'';sync();}catch(e){console.warn('v724',e);}return r;};
 AE.importerSync=()=>{try{sync();}catch(e){console.warn('v724',e);}};
 document.addEventListener('change',e=>{if(e.target&&e.target.id==='agendaImportClub')sync();});
 setInterval(()=>{const p=$id('communityPanelAgenda');if(p&&p.getClientRects().length)sync();},800);
 sync();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(start,0),{once:true});else setTimeout(start,0);
})();
}


/* in the order the patches used to load */
function agendaEngineStart(){
  agendaPartPickers();
  agendaPartSpeakerNote();
  agendaPartSpeakerRows();
  agendaPartAutoImport();
  agendaPartNewFromClub();
  agendaPartEvaluators();
  agendaPartEssentials();
  agendaPartMemberList();
  agendaPartImportReset();
  agendaPartWordStatus();
  agendaPartWordLookup();
  agendaPartBadgeRepair();
  agendaPartGenerateGuard();
  agendaPartWordDetails();
  agendaPartTopicsBoard();
  agendaPartGallery();
  agendaPartAutoStyle();
  agendaPartPreviews();
  agendaPartPdf();
  agendaPartRoles();
  agendaPartSetupRow();
  agendaPartClubOrder();
  agendaPartFormat();
  agendaPartTopicsNumbers();
  agendaPartShortNames();
  agendaPartTopicsLabels();
  agendaPartDuration();
  agendaPartStc();
  agendaPartShortRoles();
  agendaPartNickname();
  agendaPartNumbering();
  agendaPartSpeechParts();
  agendaPartTopicsTyping();
  agendaPartTopicsSave();
  agendaPartEducationPicker();
  agendaPartCustomEducation();
  agendaPartTimingSave();
  agendaPartImporter();
}
