"""Exact edits to the v724 meeting selection, Agenda, and Poster integrations."""


def apply(html, assets, offline, community):
    def swap(old, new, label, count=1):
        nonlocal html
        found = html.count(old)
        assert found == count, (label, count, found)
        html = html.replace(old, new)

    def block(start, end, new, label):
        assert html.count(start) == 1 and html.count(end) == 1, label
        first = html.index(start)
        swap(html[first:html.index(end, first)], new, label)

    swap('      <div class="community-panel" id="communityPanelAgenda">',
         (assets / 'workspace.html').read_text() + '      <div class="community-panel" id="communityPanelAgenda">',
         'shared bar before Agenda')
    block('        <button data-community-panel="agenda"', '        <button data-community-panel="poster"',
          """        <button data-community-panel="meetings" onclick="showCommunityPanel('meetings')" type="button">Meetings</button>
""", 'single Community entry to the meeting workspace')
    block('        <button type="button" class="member-community-link" data-member-community-panel="agenda"',
          '        <button type="button" class="member-community-link" data-member-community-panel="poster"',
          """        <button type="button" class="member-community-link" data-member-community-panel="meetings" onclick="openMemberCommunityPanel('meetings')">
          <span class="member-community-icon" aria-hidden="true">≡</span><span><strong>Meetings</strong><small>Prepare, run and review meetings</small></span>
        </button>
""", 'single Member entry to the meeting workspace')
    for context in ('ttmMeetingContextV409', 'slidesMeetingContextV409'):
        swap(f'<div class="v409-meeting-context" id="{context}"></div>', '', context)
    swap('<div id="meetingToolsMeetingSummary" class="meeting-tools-meeting-summary"></div>\n', '', 'Timer context')

    block('function agendaClubChanged(clubNumber){', 'function createAgendaMeetingFromClub(){', """function agendaClubChanged(){
  meetingClubFilterTouchedV725 = true;
  renderCommunityAgendaPrototype(true);
}
""", 'club filter browses without changing the meeting')
    swap("""function createAgendaMeetingFromClub(){
  agendaGeneratedRecordId='';""", """function createAgendaMeetingFromClub(){
  if(window.hdgV725?.confirmTimer(createAgendaMeetingFromClub))return;""", 'guard new meeting')
    swap("""  const record=communityAgendaCurrentRecord();if(!record)return;
  agendaGeneratedRecordId='';
  const club=""", """  const record=communityAgendaCurrentRecord();if(!record)return;
  generatedMeetingsV725.delete(record.id);
  const club=""", 'invalidate the edited Agenda')
    for name in ('addAgendaSpeakerRow()', 'removeAgendaSpeakerRow(index)'):
        old = f'function {name}{{\n  const record=communityAgendaCurrentRecord();if(!record)return;'
        swap(old, old + '\n  generatedMeetingsV725.delete(record.id);', name)

    block('function communityAgendaCurrentRecord(){', 'function agendaSafeValue(value,fallback=',
          (assets / 'selection.js').read_text(), 'exact meeting selection and picker')
    if offline:
        block('<script id="v478-remember-active-meeting">', '<script id="v481-bsc-canva-flow">',
              '', 'restore the same v478 key in the exact resolver')
    else:
        assert '<script id="v478-remember-active-meeting">' not in html
    block('if(card&&typeof window.selectCommunityAgendaMeeting', '/* Redraw after anything that changes',
          """if(card){window.selectCommunityAgendaMeeting(card.dataset.v690Id);render(true);}
});
""", 'saved card uses the exact selection path')
    swap("return store().filter(r=>r&&r.id&&parts(r.meetingDate))",
         "return store().filter(r=>r&&r.id&&meetingClubAllowedV725(r.clubNumber))", 'saved cards use the Agenda club scope')
    swap("""const p=parts(r.meetingDate),b=brand(r.clubNumber,r.clubName),t=p.t===today.getTime()?'Today':r.id===next?'Next':'';""",
         """const p=parts(r.meetingDate),b=brand(r.clubNumber,r.clubName),t=p?.t===today.getTime()?'Today':r.id===next?'Next':'';""", 'undated card label')
    swap('list.filter(r=>parts(r.meetingDate).t>=today.getTime())',
         'list.filter(r=>parts(r.meetingDate)?.t>=today.getTime())', 'undated records are not upcoming')
    swap("p.t<today.getTime()?' is-past'", "p?.t<today.getTime()?' is-past'", 'undated cards are not past')
    swap("${p.dow}</small><b>${p.day}</b><small>${p.mon}${p.y!==thisYear?' '+String(p.y).slice(2):''}",
         "${E(p?.dow||'DATE')}</small><b>${p?.day||'—'}</b><small>${p?p.mon+(p.y!==thisYear?' '+String(p.y).slice(2):''):'TBA'}",
         'undated records can be selected')
    if offline:
        swap("""    const currentId=meetingSelect?.value||'';""",
             """    const currentId=communityAgendaCurrentRecord()?.id||'';
    if(window.hdgV725?.confirmTimer(()=>resetAgendaWorkspaceFromImport(removeImportedRecord)))return;""",
             'guard clearing an imported record')
        swap("    try{agendaGeneratedRecordId='';}catch(_){ }",
             "    generatedMeetingsV725.delete(currentId);\n    selectCommunityAgendaMeeting('');", 'clear current meeting')
        swap("try{renderCommunityAgendaPrototype();}catch(_){try{renderCommunityAgendaRecord();}",
             "try{renderCommunityAgendaPrototype(true);}catch(_){try{renderCommunityAgendaRecord();}", 'keep club cleared')
        swap("const selectedId=document.getElementById('agendaMeetingSelect')?.value||'';",
             "const selectedId=communityAgendaCurrentRecord()?.id||'';", 'empty roster checks the exact record')
    else:
        reset = """  function resetAgendaWorkspaceFromImport(){
    agendaGeneratedRecordId='';"""
        swap(reset, """  function resetAgendaWorkspaceFromImport(){
    if(window.hdgV725?.confirmTimer(resetAgendaWorkspaceFromImport))return;
    generatedMeetingsV725.delete(communityAgendaCurrentRecord()?.id);
    selectCommunityAgendaMeeting('');""", 'guard clearing hosted Agenda selection')
        swap("""    renderCommunityAgendaPrototype();
  }
  window.resetAgendaWorkspaceFromImport=resetAgendaWorkspaceFromImport;""",
             """    renderCommunityAgendaPrototype(true);
  }
  window.resetAgendaWorkspaceFromImport=resetAgendaWorkspaceFromImport;""", 'keep hosted club cleared')
        if community:
            swap("if(typeof global.agendaGeneratedRecordId==='undefined')global.agendaGeneratedRecordId='';\n",
                 '', 'remove obsolete hosted generation initializer')
    swap("""  agendaGeneratedRecordId='';
  const store=agendaStore();
  parsed.forEach(record=>{""", """  if(window.hdgV725?.confirmTimer(()=>agendaSaveParsedRecords(parsed,label)))return;
  if(parsed.some(record=>!meetingClubAllowedV725(record.clubNumber)))return;
  const store=agendaStore();
  parsed.forEach(record=>{
    generatedMeetingsV725.delete(record.id);""", 'guard import and invalidate imported Agenda')
    swap("""      const previous=store[idx];
      if(!record.agendaFlow""", """      const previous=store[idx];
      generatedMeetingsV725.delete(previous.id);
      record.id=previous.id;
      if(!record.agendaFlow""", 'reimport preserves the saved meeting ID')
    swap("""    agendaSaveParsedRecords([record],'WhatsApp meeting');""",
         """    if(window.hdgV725?.confirmTimer(parseAndSaveAgendaRoster))return;
    if(!agendaSaveParsedRecords([record],'WhatsApp meeting'))return;""", 'resume the complete import after timer resolution')
    swap("  agendaGeneratedRecordId=record.id;", "  generatedMeetingsV725.add(record.id);", 'mark generated Agenda')
    swap("typeof agendaGeneratedRecordId==='undefined'||agendaGeneratedRecordId!==record.id",
         "!generatedMeetingsV725.has(record.id)", 'PDF generation check')
    swap("typeof agendaGeneratedRecordId!=='undefined' && ", '', 'redundant generation test')
    swap("typeof agendaGeneratedRecordId!=='undefined'&&", '', 'redundant generation tests', 5)
    swap('agendaGeneratedRecordId===record.id', 'generatedMeetingsV725.has(record.id)', 'generation by record', 8)
    swap('agendaGeneratedRecordId===record?.id', 'generatedMeetingsV725.has(record?.id)', 'generation by optional record')
    swap('agendaGeneratedRecordId===r.id', 'generatedMeetingsV725.has(r.id)', 'generation in the v409 editor')
    swap('agendaGeneratedRecordId===rec.id', 'generatedMeetingsV725.has(rec.id)', 'generation in preview refresh')
    swap(" const r=record();let generated='';try{generated=agendaGeneratedRecordId;}catch(_){}\n const step=!r?0:(generated===r.id?2:1);",
         " const r=record();\n const step=!r?0:(generatedMeetingsV725.has(r.id)?2:1);", 'v724 Start Review Generate strip')
    assert 'agendaGeneratedRecordId' not in html

    swap("['meetingDate','startTime','endTime','venue','timezone','mode'].forEach(k=>",
         "['startTime','endTime','venue','timezone','mode'].forEach(k=>", 'saved poster date comes from its own record')
    swap("meetingDate:d.meetingDate||'',startTime:d.startTime||'',endTime:d.endTime||'',venue:d.venue||",
         "meetingDate:d.meetingDate||'',startTime:pub.startTime||meetingTimeLabel(pub.meetingSchedule||''),endTime:d.endTime||'',venue:d.venue||",
         'poster schedule fallback uses the listed club time')
    swap("s.title=themeParts.title||'Regular Meeting';",
         "s.title=themeParts.title||(item?.rawRecord?'':'Regular Meeting');", 'leave a missing saved meeting title empty')
    swap("if(!state.title)state.title=state.theme||'Regular Meeting';",
         "if(!state.title&&!state.verifiedMeetingDraftV725)state.title=state.theme||'Regular Meeting';",
         'preserve the empty title in linked meeting form fields')
    swap("  theme=theme||'Regular Meeting';",
         "  if(!s.verifiedMeetingDraftV725)theme=theme||'Regular Meeting';",
         'preserve the empty title in poster artwork')
    swap("""  function applyClubAndMeeting(club,item,clearRegistration){
    const s=st();if(!club)return;""", """  function applyClubAndMeeting(club,item,clearRegistration,s=st()){
    if(!club)return;
    s.preparedSpeakersV725=(item?.record?.speakers||[]).map(speaker=>({
      name:agendaMeetingPersonName(speaker.name,item.record)||agendaPrintValue(speaker.name),
      title:agendaPrintValue(speaker.title)
    })).filter(speaker=>speaker.name||speaker.title);""", 'prefill editable prepared speakers')
    swap("""    s.dataSourceLabel=String(item?.subtitle||rec._posterSourceLabel||'').trim();
    try{if(typeof persistLocalState==='function')persistLocalState();}catch(_){ }
  }
  function syncMeetingPicker(){""", """    s.dataSourceLabel=String(item?.subtitle||rec._posterSourceLabel||'').trim();
  }
""" + (assets / 'poster.js').read_text() + """  function syncMeetingPicker(){""", 'poster draft storage and Agenda field comparison')
    swap("""    const s=st();s.clubId=value||'';s.meetingRecordId='';s.registerUrl='';""",
         """    const previous=st();
    stashPosterDraftV725(previous);
    db.ui.clubPosterGenerator={ratio:previous.ratio||'4:5',clubId:value||''};
    const s=st();""", 'stash poster on club change')
    swap('if(item)applyClubAndMeeting(club,item,true);else{s.clubId=value;',
         'if(item)loadPosterDraftV725(club,item);else{s.clubId=value;', 'restore poster for club picker')
    swap("""    window.renderPosterGenerator(true);
  };
  window.posterGeneratorMeetingChanged=function(value){const s=st(),club=clubById(s.clubId);if(!club)return;s.meetingRecordId=value||'';const item=recordFor(club,value);if(item)applyClubAndMeeting(club,item,true);window.renderPosterGenerator(true);};
  window.posterGeneratorReloadDatabase=function(){const s=st(),club=clubById(s.clubId);if(!club)return;const item=recordFor(club,s.meetingRecordId)||choosePreferred(club);const reg=s.registerUrl;if(item)applyClubAndMeeting(club,item,false);s.registerUrl=reg;window.renderPosterGenerator(true);};""",
         """    persistLocalState();
    window.renderPosterGenerator(true);
  };
  window.posterGeneratorMeetingChanged=function(value){
    const s=st(),club=clubById(s.clubId);if(!club)return;
    const item=recordFor(club,value);
    if(item)loadPosterDraftV725(club,item);
    else if(!value){stashPosterDraftV725(s);db.ui.clubPosterGenerator={ratio:s.ratio,clubId:s.clubId};}
    persistLocalState();window.renderPosterGenerator(true);
  };
  window.posterGeneratorReloadDatabase=function(){window.hdgV725?.reviewPosterUpdates();};""",
         'poster picker restores drafts and reload opens review')
    swap("""    const s=st();
    try{baseRender?.(!!s.clubId&&!!s.meetingRecordId);}""", """    const s=st(),clubForDraft=clubById(s.clubId);
    const item=clubForDraft&&s.meetingRecordId&&s.verifiedMeetingDraftV725!==s.meetingRecordId&&recordFor(clubForDraft,s.meetingRecordId);
    if(item&&meetingClubAllowedV725(clubForDraft.number))loadPosterDraftV725(clubForDraft,item);
    try{baseRender?.(!!s.clubId&&!!s.meetingRecordId);}""", 'validate restored meeting drafts before populating the form')
    swap("""    const id=document.getElementById('agendaMeetingSelect')?.value||'';
    return id?agendaRecord(id):null;""", """    return communityAgendaCurrentRecord();""", 'Agenda–Poster bridge reads exact meeting')
    bridge_start = '  function adoptAgendaInPoster(record){' if offline else '  function adoptContextInAgenda(){'
    block(bridge_start, '  const baseAgendaSelect=window.selectCommunityAgendaMeeting;',
          """  function adoptAgendaInPoster(record){
    if(!record||syncing||!meetingClubAllowedV725(record.clubNumber))return;
    syncing=true;
    try{window.posterMeetingV725.open(record);}
    finally{syncing=false;}
    refreshLinkUI();
  }

""", 'poster adopts exact ID without automatic field refresh')
    swap('        const record=agendaRecord(id)||agendaCurrentExact();',
         '        const record=result&&agendaCurrentExact();', 'bridge respects rejected selections')
    if offline:
        swap('          adoptAgendaInPoster(record);\n', '', 'selecting an Agenda leaves poster edits alone')
    bridge_nav = '  const baseShow=window.showCommunityPanel;' if offline else '  window.openPosterMeetingInAgenda=function(){'
    block(bridge_nav, '  // Bootstrap from whichever tool',
          """  window.openCurrentMeetingPosterV725=function(){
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

""", 'explicit Agenda and Poster navigation')
    block('  function sameLogicalMeeting(record,s){', '  function setContext(data,source){',
          '', 'remove date-based poster identity')
    swap("  function clubByNumber(number){return (db.clubs||[]).find(c=>norm(c.number)===norm(number))||null;}\n",
         '', 'remove unused Agenda–Poster club lookup')
    swap("  const norm=(v)=>String(v||'').trim().toLowerCase().replace(/[^a-z0-9]+/g,'');\n",
         '', 'remove unused Agenda–Poster normalizer')
    swap("window.posterSeriesNameV500(s,club))||club.name||'Toastmasters Club'",
         "window.posterSeriesNameV500(s,club))||s.clubDisplayNameV725||club.name||'Toastmasters Club'", 'poster club display name participates in review')
    swap('body=posterGradV651(body,D);return `<svg',
         'body=posterGradV651(body,D);body=posterSpeakersArtV725(body,D);return `<svg',
         'render prepared speakers in the same SVG used for preview and PNG')
    swap(' function svgFor(layout,D){', (assets / 'poster-art.js').read_text() + ' function svgFor(layout,D){',
         'prepared-speaker section uses the existing SVG renderer')
    swap("['renderAgendaMeetingTools','meetingTimerPerson']",
         "['renderAgendaMeetingTools','communityPanelMeetingTools']", 'lazy Timer and Ballot panel visibility')
    swap("window.posterBackgroundImageChangedV365=function(file){if(!file)return;const reader=new FileReader();",
         "window.posterBackgroundImageChangedV365=function(file){if(!file)return;const draft=db.ui.clubPosterGenerator;const reader=new FileReader();",
         'capture the meeting for an in-progress background upload')
    swap("db.ui=db.ui||{};const s=db.ui.clubPosterGenerator=db.ui.clubPosterGenerator||{ratio:'4:5'};s.backgroundImage=url;",
         "const s=window.posterMeetingV725.uploadTarget(draft);if(!s)return;s.backgroundImage=url;",
         'background upload writes to its original draft')
    swap("try{const url=await shrink(inp.files[0]);const s=st(),f=entry(true);",
         "try{const draft=st(),name=draft.speakerName,f=entry(true);const url=await shrink(inp.files[0]);const s=window.posterMeetingV725.uploadTarget(draft);",
         'featured photo upload remembers its meeting and person')
    swap("f.e.updated=new Date().toISOString();use(s,f.k,f.e,i);save();rerender();",
         "f.e.updated=new Date().toISOString();if(s&&s.speakerName===name)use(s,f.k,f.e,i);save();rerender();",
         'featured photo stays with its original draft and person')
    swap("if(!f)return;const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,640/",
         "if(!f)return;const draft=st();const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,640/",
         'original photo uploader captures the meeting')
    swap("st().personPhoto=c.toDataURL('image/jpeg',0.86);",
         "const target=window.posterMeetingV725.uploadTarget(draft);if(!target)return;target.personPhoto=c.toDataURL('image/jpeg',0.86);",
         'original photo uploader writes to the captured meeting')
    return html
