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
