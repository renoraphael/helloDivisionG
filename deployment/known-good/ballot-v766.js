/* Known-good ballot (live and web voting) code, taken from the v766 leader app (30 Dec 2026), when it worked.
 * Restore from here if a later version breaks it. Pieces are in the order they appear in the app:
 * top-level functions and the app's named <script> blocks.
 * Changed for the public repository: embedded pictures are replaced by REMOVED_IMAGE, saved
 * officer details and emails are removed, and people's names are made up. Put those back from
 * the app when restoring. */

/* ===== function setBallotAdminView ===== */
function setBallotAdminView(view){
  ballotAdminView=['setup','entry','results'].includes(view)?view:'setup';
  document.querySelectorAll('[data-ballot-admin-view]').forEach(b=>b.classList.toggle('active',b.dataset.ballotAdminView===ballotAdminView));
  ['setup','entry','results'].forEach(v=>{const el=$(`ballotAdmin${v[0].toUpperCase()+v.slice(1)}`);if(el)el.classList.toggle('active',v===ballotAdminView);});
  if(ballotAdminView!=='results'){meetingBallotPrivateResultsVisible=false;meetingBallotTogglePrivateResults(false);}
}

/* ===== function meetingBallotTogglePrivateResults ===== */
function meetingBallotTogglePrivateResults(show){
  meetingBallotPrivateResultsVisible=!!show;
  const lock=$('meetingBallotResultsLock'),privateEl=$('meetingBallotResultsPrivate');
  if(lock)lock.hidden=meetingBallotPrivateResultsVisible;
  if(privateEl)privateEl.hidden=!meetingBallotPrivateResultsVisible;
}

/* ===== function meetingBallotBuilderHTML ===== */
function meetingBallotBuilderHTML(record){
  const cats=[['prepared','Prepared Speaker'],['evaluation','Evaluation'],['topics','Table Topics']];
  return cats.map(([key,label])=>{const rows=meetingBallotCategoryCandidates(record,key);return `<div class="ballot-builder-card"><span>${esc(label)}</span><strong>${rows.length} candidate${rows.length===1?'':'s'}</strong><small>${rows.length?esc(rows.map(x=>x.name).join(' · ')):'No candidates yet'}</small></div>`;}).join('');
}

/* ===== function meetingBallotPublish ===== */
function meetingBallotPublish(){
  const record=communityAgendaCurrentRecord();if(!record)return;const data=agendaMeetingToolData(record);data.ballotPublished=true;data.ballotPublishedAt=new Date().toISOString();saveData();renderMeetingBallot(record);
}

/* ===== function meetingBallotOpenPublicPreview ===== */
function meetingBallotOpenPublicPreview(){
  const record=communityAgendaCurrentRecord();if(!record)return;const data=agendaMeetingToolData(record);if(!data.ballotPublished){meetingBallotPublish();}
  const categories=[['prepared','Favorite Prepared Speaker'],['evaluation','Favorite Evaluation'],['topics','Favorite Table Topics']];
  const body=categories.map(([key,title])=>{const rows=meetingBallotCategoryCandidates(record,key);return `<div style="margin:22px 0"><strong style="font-size:22px">${esc(title)}</strong>${rows.map(r=>`<div style="margin-top:10px;padding:11px 14px;border:1px solid rgba(255,255,255,.18);border-radius:12px">${esc(r.name)}${r.detail?` · ${esc(r.detail)}`:''}</div>`).join('')}<div style="margin-top:10px;padding:11px 14px;border:1px solid rgba(255,255,255,.18);border-radius:12px">No favorite</div></div>`;}).join('');
  const overlay=$('agendaSecretSlideOverlay'),content=$('agendaSecretSlideContent');if(!overlay||!content)return;content.innerHTML=`<strong>${esc(record.clubName)} Ballot</strong><p>VOTE YOUR FAVORITE</p>${body}`;overlay.classList.add('active');overlay.setAttribute('aria-hidden','false');
}

/* ===== function meetingBallotWinnerSummary ===== */
function meetingBallotWinnerSummary(record){
  const result={};[['prepared','Prepared Speaker'],['evaluation','Evaluation'],['topics','Table Topics']].forEach(([key,label])=>{const rows=meetingBallotTallyFor(record,key);const max=rows.length?rows[0].count:0;const winners=max>0?rows.filter(x=>x.count===max):[];result[key]={label,count:max,names:winners.map(x=>x.name),ready:winners.length>0};});return result;
}

/* ===== function meetingBallotHallOfFameText ===== */
function meetingBallotHallOfFameText(record){
  const r=meetingBallotWinnerSummary(record);const parts=[];
  if(r.prepared.ready)parts.push(`Favorite Speaker · ${r.prepared.names.join(' / ')}`);
  if(r.evaluation.ready)parts.push(`Favorite Evaluation · ${r.evaluation.names.join(' / ')}`);
  if(r.topics.ready)parts.push(`Favorite Table Topics · ${r.topics.names.join(' / ')}`);
  return parts.join(' · ')||'Ballot results pending';
}

/* ===== function meetingBallotCategoryCandidates ===== */
function meetingBallotCategoryCandidates(record,category){
  if(category==='prepared')return (record.speakers||[]).filter(s=>agendaPrintValue(s.name)).map((s,i)=>({id:`p${i}`,name:agendaMeetingPersonName(s.name,record)||s.name,detail:s.title||''}));
  if(category==='evaluation')return (record.speakers||[]).filter(s=>agendaPrintValue(s.evaluator)).map((s,i)=>({id:`e${i}`,name:agendaMeetingPersonName(s.evaluator,record)||s.evaluator,detail:`evaluating ${agendaMeetingPersonName(s.name,record)||s.name||''}`}));
  const topics=agendaMeetingToolData(record)?.topics||[];return topics.map((name,i)=>({id:`t${i}`,name,detail:''}));
}

/* ===== function meetingBallotSaveTopics ===== */
function meetingBallotSaveTopics(){
  const record=communityAgendaCurrentRecord();if(!record)return;const raw=$('meetingTopicsNames')?.value||'';const names=[...new Set(raw.split(/[,\n;]/).map(x=>x.trim()).filter(Boolean))];agendaMeetingToolData(record).topics=names;saveData();renderMeetingBallot(record);syncAgendaPresentationResults(record);
}

/* ===== function meetingBallotChoiceHTML ===== */
function meetingBallotChoiceHTML(record,category,title){
  const candidates=meetingBallotCategoryCandidates(record,category);
  const name=`ballot-${category}`;
  const emptyMessage=category==='topics'?'Add Table Topics contestants above.':'No candidates in this meeting record.';
  const choices=candidates.length
    ? candidates.map(c=>`<label class="ballot-choice"><input type="radio" name="${name}" value="${esc(c.id)}"><span>${esc(c.name)}${c.detail?`<small>${esc(c.detail)}</small>`:''}</span></label>`).join('')
    : `<div class="small">${esc(emptyMessage)}</div>`;
  return `<div class="ballot-category"><strong>${esc(title)}</strong>${choices}<label class="ballot-choice"><input type="radio" name="${name}" value=""><span>No favorite</span></label></div>`;
}

/* ===== function meetingBallotSubmit ===== */
function meetingBallotSubmit(){
  const record=communityAgendaCurrentRecord();if(!record)return;const data=agendaMeetingToolData(record);const choice=(cat)=>document.querySelector(`input[name="ballot-${cat}"]:checked`)?.value||'';data.ballots.push({id:`ballot-${Date.now()}`,prepared:choice('prepared'),evaluation:choice('evaluation'),topics:choice('topics')});saveData();renderMeetingBallot(record);syncAgendaPresentationResults(record);
}

/* ===== function meetingBallotUndo ===== */
function meetingBallotUndo(){const record=communityAgendaCurrentRecord();if(!record)return;const data=agendaMeetingToolData(record);data.ballots.pop();saveData();renderMeetingBallot(record);syncAgendaPresentationResults(record);}

/* ===== function meetingBallotReset ===== */
function meetingBallotReset(){const record=communityAgendaCurrentRecord();if(!record)return;const data=agendaMeetingToolData(record);if(!data.ballots.length)return;if(!confirm('Reset all ballot counts for this meeting?'))return;data.ballots=[];saveData();renderMeetingBallot(record);syncAgendaPresentationResults(record);}

/* ===== function meetingBallotTallyFor ===== */
function meetingBallotTallyFor(record,category){
  const data=agendaMeetingToolData(record),candidates=meetingBallotCategoryCandidates(record,category),counts=Object.fromEntries(candidates.map(c=>[c.id,0]));data.ballots.forEach(b=>{if(b[category]&&b[category] in counts)counts[b[category]]++});return candidates.map(c=>({...c,count:counts[c.id]||0})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
}

/* ===== function meetingBallotTallyCard ===== */
function meetingBallotTallyCard(record,category,title){
  const rows=meetingBallotTallyFor(record,category),max=rows.length?rows[0].count:0,winners=max>0?rows.filter(x=>x.count===max):[];
  return `<div class="ballot-tally-card"><span>${esc(title)}</span><strong>${agendaMeetingToolData(record)?.ballots?.length||0} ballots entered</strong>${rows.length?rows.map(r=>`<div class="ballot-tally-row"><span>${esc(r.name)}</span><b>${r.count}</b></div>`).join(''):'<div class="small">No candidates yet.</div>'}${winners.length?`<div class="ballot-winner">${winners.length>1?'Tie':'Leader'} · ${esc(winners.map(x=>x.name).join(' / '))}</div>`:''}</div>`;
}

/* ===== function renderMeetingBallot ===== */
function renderMeetingBallot(record){
  const entry=$('meetingBallotEntry'),tally=$('meetingBallotTally'),topicInput=$('meetingTopicsNames'),role=$('meetingBallotRole'),builder=$('meetingBallotBuilder'),pub=$('meetingBallotPublishStatus'),entryStatus=$('meetingBallotEntryStatus');if(!entry||!tally)return;
  const data=agendaMeetingToolData(record);if(topicInput&&document.activeElement!==topicInput)topicInput.value=(data.topics||[]).join(', ');
  if(builder)builder.innerHTML=meetingBallotBuilderHTML(record);
  entry.innerHTML=meetingBallotChoiceHTML(record,'prepared','Favorite Prepared Speaker')+meetingBallotChoiceHTML(record,'evaluation','Favorite Evaluation')+meetingBallotChoiceHTML(record,'topics','Favorite Table Topics');
  tally.innerHTML=meetingBallotTallyCard(record,'prepared','Prepared Speaker')+meetingBallotTallyCard(record,'evaluation','Evaluation')+meetingBallotTallyCard(record,'topics','Table Topics');
  if(role)role.textContent=record.roles?.ballotCounter&&!agendaIsPlaceholder(record.roles.ballotCounter)?`Ballot Counter · ${agendaMeetingPersonName(record.roles.ballotCounter,record)||record.roles.ballotCounter}`:'Ballot Counter · private control room';
  if(pub){pub.className=`ballot-publish-status ${data.ballotPublished?'ready':''}`;pub.textContent=data.ballotPublished?`Ballot ready · ${(data.ballots||[]).length} response${(data.ballots||[]).length===1?'':'s'} received. Candidate changes refresh automatically.`:'Ballot has not been created yet.';}
  if(entryStatus)entryStatus.textContent=`${(data.ballots||[]).length} ballot${(data.ballots||[]).length===1?'':'s'} recorded · running results remain hidden here.`;
  meetingBallotTogglePrivateResults(meetingBallotPrivateResultsVisible);
  renderMeetingToolsMeetingSummary(record);
}

/* ===== function guestBallotDemoSection ===== */
function guestBallotDemoSection(key,title){const rows=GUEST_BALLOT_DEMO[key]||[];return `<div class="ballot-demo-section"><strong>${esc(title)}</strong>${rows.map((r,i)=>`<label class="ballot-demo-choice"><input type="radio" name="guest-demo-${key}" value="${i}"><span>${esc(r.name)}<small>${esc(r.detail)}</small></span></label>`).join('')}<label class="ballot-demo-choice"><input type="radio" name="guest-demo-${key}" value=""><span>No favorite</span></label></div>`}

/* ===== function renderGuestBallotDemo ===== */
function renderGuestBallotDemo(){const wrap=$('guestBallotDemoChoices');if(!wrap)return;wrap.innerHTML=guestBallotDemoSection('topics','Favorite Table Topics')+guestBallotDemoSection('prepared','Favorite Prepared Speaker')+guestBallotDemoSection('evaluation','Favorite Evaluation')}

/* ===== function openGuestBallotDemo ===== */
function openGuestBallotDemo(){renderGuestBallotDemo();$('guestBallotDemoForm')?.classList.remove('hidden');$('guestBallotDemoSuccess')?.classList.remove('active');const o=$('guestBallotDemoOverlay');if(o){o.classList.add('open');o.setAttribute('aria-hidden','false')}setTimeout(()=>document.querySelector('#guestBallotDemoOverlay input')?.focus(),30)}

/* ===== function closeGuestBallotDemo ===== */
function closeGuestBallotDemo(){const o=$('guestBallotDemoOverlay');if(o){o.classList.remove('open');o.setAttribute('aria-hidden','true')}}

/* ===== function resetGuestBallotDemo ===== */
function resetGuestBallotDemo(){renderGuestBallotDemo();$('guestBallotDemoForm')?.classList.remove('hidden');$('guestBallotDemoSuccess')?.classList.remove('active')}

/* ===== function submitGuestBallotDemo ===== */
function submitGuestBallotDemo(){const cats=['topics','prepared','evaluation'];const any=cats.some(k=>document.querySelector(`input[name="guest-demo-${k}"]:checked`));if(!any){alert('Choose at least one category first, or select No favorite.');return}$('guestBallotDemoForm')?.classList.add('hidden');$('guestBallotDemoSuccess')?.classList.add('active')}

/* ===== script v333-live-ballot-publishing-script ===== */
(function(){
  function ballotSessionCode(){
    const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let out='';
    if(window.crypto?.getRandomValues){const a=new Uint8Array(6);crypto.getRandomValues(a);for(const n of a)out+=alphabet[n%alphabet.length];return out;}
    for(let i=0;i<6;i++)out+=alphabet[Math.floor(Math.random()*alphabet.length)];return out;
  }
  function ballotThemeClass(record){
    const name=typeof normalized==='function'?normalized(record?.clubName||''):String(record?.clubName||'').toLowerCase().replace(/\W+/g,'');
    const num=String(record?.clubNumber||'').replace(/\D/g,'').padStart(8,'0');
    if(num==='28680376'||name.includes('balispeakers'))return 'theme-bsc';
    if(num==='00763437'||name.includes('balitoastmasters'))return 'theme-btc';
    if(name.includes('magicalbali'))return 'theme-magical';
    return 'theme-division';
  }
  function ballotMeetingMeta(record){
    return [typeof agendaPrettyDateLong==='function'?agendaPrettyDateLong(record?.meetingDate):record?.meetingDate,record?.theme,record?.venue].filter(Boolean).join(' · ');
  }
  function ensureBallotSession(record){
    const data=agendaMeetingToolData(record);
    if(!data.ballotSessionCode)data.ballotSessionCode=ballotSessionCode();
    if(typeof data.ballotOpen!=='boolean')data.ballotOpen=!!data.ballotPublished;
    return data;
  }
  function publicCandidateRows(record,category){
    const rows=meetingBallotCategoryCandidates(record,category)||[];
    // People may vote before the Timer's report; explicitly disqualified candidates are the only ones removed.
    return rows.filter(r=>r?.timing?.qualified!==false);
  }
  function publicCategoryHTML(record,key,title,prefix='public-ballot'){
    const rows=publicCandidateRows(record,key);
    const name=`${prefix}-${key}`;
    const choices=rows.length?rows.map(r=>`<label class="meeting-public-choice"><input type="radio" name="${name}" value="${esc(r.id)}"><span>${esc(r.name)}${r.detail?`<small>${esc(r.detail)}</small>`:''}</span></label>`).join(''):'<div class="small">No eligible candidates yet.</div>';
    return `<section class="meeting-public-category"><strong>${esc(title)}</strong>${choices}<label class="meeting-public-choice"><input type="radio" name="${name}" value=""><span>No favorite</span></label></section>`;
  }
  function renderMeetingPublicBallot(record){
    if(!record)return;
    const data=ensureBallotSession(record);
    const card=document.getElementById('meetingPublicBallotCard');
    if(card)card.className=`meeting-public-ballot-card ${ballotThemeClass(record)}`;
    const title=document.getElementById('meetingPublicBallotTitle');if(title)title.textContent=`${record.clubName||'Toastmasters'} Ballot`;
    const meta=document.getElementById('meetingPublicBallotMeta');if(meta)meta.textContent=ballotMeetingMeta(record);
    const kicker=document.getElementById('meetingPublicBallotKicker');if(kicker)kicker.textContent=`LIVE BALLOT · ${data.ballotSessionCode}`;
    const choices=document.getElementById('meetingPublicBallotChoices');
    if(choices)choices.innerHTML=publicCategoryHTML(record,'prepared','Favorite Prepared Speaker')+publicCategoryHTML(record,'evaluation','Favorite Evaluation')+publicCategoryHTML(record,'topics','Favorite Table Topics');
  }
  window.renderMeetingPublicBallot=renderMeetingPublicBallot;
  window.closeMeetingPublicBallot=function(){const o=document.getElementById('meetingPublicBallotOverlay');if(o){o.classList.remove('open');o.setAttribute('aria-hidden','true')}};
  window.meetingBallotOpenPublicPreview=function(){
    const record=communityAgendaCurrentRecord();if(!record)return;
    const data=ensureBallotSession(record);
    if(!data.ballotPublished||!data.ballotOpen){window.meetingBallotPublish();}
    renderMeetingPublicBallot(record);
    document.getElementById('meetingPublicBallotForm')?.classList.remove('hidden');
    document.getElementById('meetingPublicBallotSuccess')?.classList.remove('active');
    const o=document.getElementById('meetingPublicBallotOverlay');if(o){o.classList.add('open');o.setAttribute('aria-hidden','false')}
    setTimeout(()=>document.querySelector('#meetingPublicBallotOverlay input')?.focus(),30);
  };
  window.meetingBallotPublish=function(){
    const record=communityAgendaCurrentRecord();if(!record)return;
    const data=ensureBallotSession(record);data.ballotPublished=true;data.ballotOpen=true;data.ballotPublishedAt=new Date().toISOString();
    saveData();renderMeetingBallot(record);renderMeetingToolsMeetingSummary(record);renderMeetingBallotPublicSession(record);
  };
  window.meetingBallotCloseVoting=function(){
    const record=communityAgendaCurrentRecord();if(!record)return;
    const data=ensureBallotSession(record);data.ballotOpen=false;saveData();renderMeetingBallot(record);renderMeetingBallotPublicSession(record);closeMeetingPublicBallot();
  };
  window.meetingBallotSubmitPublic=function(){
    const record=communityAgendaCurrentRecord();if(!record)return;
    const data=ensureBallotSession(record);if(!data.ballotOpen){alert('Voting is closed for this meeting.');return;}
    const cats=['prepared','evaluation','topics'];
    const selected={};let complete=true;
    cats.forEach(cat=>{const input=document.querySelector(`input[name="public-ballot-${cat}"]:checked`);if(!input)complete=false;selected[cat]=input?.value||'';});
    if(!complete){alert('Choose one option in each category, including “No favorite” if needed.');return;}
    data.ballots.push({id:`ballot-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,prepared:selected.prepared,evaluation:selected.evaluation,topics:selected.topics,source:'public',sessionCode:data.ballotSessionCode,submittedAt:new Date().toISOString()});
    saveData();renderMeetingBallot(record);renderMeetingToolsMeetingSummary(record);renderMeetingBallotPublicSession(record);syncAgendaPresentationResults(record);
    document.getElementById('meetingPublicBallotForm')?.classList.add('hidden');document.getElementById('meetingPublicBallotSuccess')?.classList.add('active');
  };
  window.meetingBallotPublicNextVoter=function(){
    const record=communityAgendaCurrentRecord();if(!record)return;renderMeetingPublicBallot(record);document.getElementById('meetingPublicBallotForm')?.classList.remove('hidden');document.getElementById('meetingPublicBallotSuccess')?.classList.remove('active');window.scrollTo?.(0,0);
  };
  window.renderMeetingBallotPublicSession=function(record){
    const host=document.getElementById('meetingBallotPublicSession');if(!host)return;
    if(!record){host.innerHTML='<div class="small">Select a meeting to create its attendee ballot.</div>';return;}
    const data=ensureBallotSession(record);const responses=(data.ballots||[]).length;
    host.innerHTML=`<div class="session-head"><div><span>Published voting screen</span><strong>${esc(record.clubName||'Meeting ballot')}</strong></div><div class="session-state ${data.ballotOpen?'open':''}">${data.ballotOpen?'● Voting open':'Voting closed'}</div></div><div class="session-grid"><div class="session-item"><span>Session code</span><strong>${esc(data.ballotSessionCode||'—')}</strong></div><div class="session-item"><span>Responses</span><strong>${responses}</strong></div><div class="session-item"><span>Meeting</span><strong>${esc(typeof agendaPrettyDate==='function'?agendaPrettyDate(record.meetingDate):record.meetingDate||'—')}</strong></div></div><div class="session-note"><b>Local publishing:</b> this standalone HTML can collect votes on this browser/device and count them immediately. True attendee-phone voting requires a shared sync backend because IndexedDB/localStorage are private to each browser.</div>`;
  };

  // Extend renderMeetingBallot without changing the private tally logic.
  const oldRenderMeetingBallot=window.renderMeetingBallot;
  if(typeof oldRenderMeetingBallot==='function'){
    window.renderMeetingBallot=function(record){const out=oldRenderMeetingBallot.apply(this,arguments);if(record)renderMeetingBallotPublicSession(record);return out;};
  }

  // Active-meeting preview replaces the old fixed BSC dummy ballot.
  window.renderGuestBallotDemo=function(){
    const record=communityAgendaCurrentRecord();const wrap=document.getElementById('guestBallotDemoChoices');if(!wrap)return;
    const card=document.querySelector('#guestBallotDemoOverlay .ballot-demo-card');if(card)card.className=`ballot-demo-card ${record?ballotThemeClass(record):''}`;
    const title=document.getElementById('guestBallotDemoTitle'),meta=document.getElementById('guestBallotDemoMeta'),kicker=document.getElementById('guestBallotDemoKicker');
    if(!record){if(title)title.textContent='No meeting selected';if(meta)meta.textContent='Choose a meeting in Agenda or Timer & Ballot first.';if(kicker)kicker.textContent='PREVIEW · NOT COUNTED';wrap.innerHTML='<div class="small">No active meeting to preview.</div>';return;}
    if(title)title.textContent=`${record.clubName||'Toastmasters'} Ballot Preview`;
    if(meta)meta.textContent=ballotMeetingMeta(record);
    if(kicker)kicker.textContent='PREVIEW · ACTIVE MEETING · NOT COUNTED';
    const section=(key,label)=>{const rows=publicCandidateRows(record,key);return `<div class="ballot-demo-section"><strong>${esc(label)}</strong>${rows.length?rows.map((r,i)=>`<label class="ballot-demo-choice"><input type="radio" name="guest-demo-${key}" value="${esc(r.id)}"><span>${esc(r.name)}${r.detail?`<small>${esc(r.detail)}</small>`:''}</span></label>`).join(''):'<div class="small">No candidates yet.</div>'}<label class="ballot-demo-choice"><input type="radio" name="guest-demo-${key}" value=""><span>No favorite</span></label></div>`;};
    wrap.innerHTML=section('prepared','Favorite Prepared Speaker')+section('evaluation','Favorite Evaluation')+section('topics','Favorite Table Topics');
  };
  window.submitGuestBallotDemo=function(){
    const record=communityAgendaCurrentRecord();if(!record)return;
    const cats=['prepared','evaluation','topics'];const complete=cats.every(k=>document.querySelector(`input[name="guest-demo-${k}"]:checked`));
    if(!complete){alert('Choose one option in each category, including “No favorite” if needed.');return;}
    document.getElementById('guestBallotDemoForm')?.classList.add('hidden');document.getElementById('guestBallotDemoSuccess')?.classList.add('active');
  };
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('meetingPublicBallotOverlay')?.classList.contains('open'))closeMeetingPublicBallot();});
})();

/* ===== script v334-web-ballot-share-script ===== */
(function(){
  function v334EligibleCandidates(record,category){
    return (meetingBallotCategoryCandidates(record,category)||[]).filter(c=>c?.timing?.qualified!==false);
  }

  // Once Timer marks somebody disqualified, remove that person from the voting ballot entirely.
  window.meetingBallotChoiceHTML=function(record,category,title){
    const candidates=v334EligibleCandidates(record,category),name=`ballot-${category}`;
    const emptyMessage=category==='topics'?'No eligible Table Topics contestants yet.':'No eligible candidates in this meeting.';
    const choices=candidates.length?candidates.map(c=>{const suffix=c.timing.qualified===true?'Qualified':'Timing pending';return `<label class="ballot-choice"><input type="radio" name="${name}" value="${esc(c.id)}"><span>${esc(c.name)}${c.detail?`<small>${esc(c.detail)}</small>`:''}<em class="qualification-note">${esc(suffix)}${c.timing.seconds!==null?` · ${timerFormat(c.timing.seconds)}`:''}</em></span></label>`;}).join(''):`<div class="small">${esc(emptyMessage)}</div>`;
    return `<div class="ballot-category"><strong>${esc(title)}</strong>${choices}<label class="ballot-choice"><input type="radio" name="${name}" value=""><span>No favorite</span></label></div>`;
  };

  function v334BaseWebURL(){
    try{
      const u=new URL(window.location.href);
      u.hash='';u.search='';
      return u.toString();
    }catch(_){return window.location.href.split('#')[0].split('?')[0];}
  }
  function v334BallotURL(record){
    const data=agendaMeetingToolData(record);
    const u=new URL(v334BaseWebURL(),window.location.href);
    u.searchParams.set('ballot',data.ballotSessionCode||'');
    u.searchParams.set('meeting',record.id||'');
    return u.toString();
  }
  window.meetingBallotVotingURL=function(){const r=communityAgendaCurrentRecord();return r?v334BallotURL(r):'';};
  window.meetingBallotCopyLink=async function(){
    const record=communityAgendaCurrentRecord();if(!record)return;const url=v334BallotURL(record);
    try{await navigator.clipboard.writeText(url);alert('Voting link copied.');}
    catch(_){prompt('Copy this voting link:',url);}
  };
  window.meetingBallotOpenShareLink=function(){const r=communityAgendaCurrentRecord();if(!r)return;window.open(v334BallotURL(r),'_blank','noopener');};

  let v334QrLoading=null;
  function v334EnsureQrLibrary(){
    if(window.QRCode)return Promise.resolve(true);
    if(v334QrLoading)return v334QrLoading;
    v334QrLoading=new Promise(resolve=>{
      const sc=document.createElement('script');
      sc.src='https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
      sc.async=true;sc.onload=()=>resolve(!!window.QRCode);sc.onerror=()=>resolve(false);document.head.appendChild(sc);
    });
    return v334QrLoading;
  }
  async function v334RenderQR(record){
    const el=document.getElementById('meetingBallotShareQR');if(!el||!record)return;
    const url=v334BallotURL(record);
    if(location.protocol==='file:'){el.innerHTML='<small>QR activates automatically after this app is hosted on a web address.</small>';return;}
    el.innerHTML='<small>Generating QR…</small>';
    const ok=await v334EnsureQrLibrary();if(!ok){el.innerHTML='<small>QR library unavailable. The voting link above still works.</small>';return;}
    el.innerHTML='';
    try{new QRCode(el,{text:url,width:140,height:140,correctLevel:QRCode.CorrectLevel.M});}
    catch(_){el.innerHTML='<small>Could not generate QR. Use the voting link above.</small>';}
  }

  const v334PreviousPublicSession=window.renderMeetingBallotPublicSession;
  window.renderMeetingBallotPublicSession=function(record){
    if(typeof v334PreviousPublicSession==='function')v334PreviousPublicSession(record);
    const host=document.getElementById('meetingBallotPublicSession');if(!host||!record)return;
    const data=agendaMeetingToolData(record);if(!data?.ballotSessionCode)return;
    const url=v334BallotURL(record),hosted=location.protocol==='http:'||location.protocol==='https:';
    const share=document.createElement('div');share.className='meeting-ballot-share';
    share.innerHTML=`<div class="meeting-ballot-share-main"><span class="meeting-ballot-share-label">Attendee voting link</span><span class="meeting-ballot-share-url">${esc(url)}</span><div class="meeting-ballot-share-actions"><button class="btn primary" type="button" onclick="meetingBallotCopyLink()">Copy link</button><button class="btn ghost" type="button" onclick="meetingBallotOpenShareLink()">Open link</button></div><div class="meeting-ballot-share-note">${hosted?'QR and link are web-ready. For votes from different phones to appear on the host tally, connect the ballot sync API when deploying.':'This is a local file now. When hosted, the link automatically uses the published web address and generates a QR code.'}</div></div><div class="meeting-ballot-share-qr" id="meetingBallotShareQR"></div>`;
    host.appendChild(share);v334RenderQR(record);
  };

  // Optional production adapter. Define window.HELLO_DIVISION_G_BALLOT_API to a shared endpoint before deployment.
  // Expected POST body: {meetingId, sessionCode, prepared, evaluation, topics, submittedAt}.
  async function v334SubmitToSharedBackend(record,selected){
    const endpoint=String(window.HELLO_DIVISION_G_BALLOT_API||'').trim();if(!endpoint)return {mode:'local'};
    const data=agendaMeetingToolData(record);
    const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({meetingId:record.id,sessionCode:data.ballotSessionCode,prepared:selected.prepared,evaluation:selected.evaluation,topics:selected.topics,submittedAt:new Date().toISOString()})});
    if(!res.ok)throw new Error(`Voting sync failed (${res.status})`);return {mode:'shared'};
  }

  window.meetingBallotSubmitPublic=async function(){
    const record=communityAgendaCurrentRecord();if(!record)return;
    const data=agendaMeetingToolData(record);if(!data.ballotOpen){alert('Voting is closed for this meeting.');return;}
    const cats=['prepared','evaluation','topics'],selected={};let complete=true;
    cats.forEach(cat=>{const input=document.querySelector(`input[name="public-ballot-${cat}"]:checked`);if(!input)complete=false;selected[cat]=input?.value||'';});
    if(!complete){alert('Choose one option in each category, including “No favorite” if needed.');return;}
    // Revalidate at submit time so a just-disqualified contestant cannot receive a vote from a stale screen.
    for(const cat of cats){if(selected[cat]&&!v334EligibleCandidates(record,cat).some(c=>c.id===selected[cat])){alert('One selected contestant is no longer eligible. The ballot will refresh.');window.renderMeetingPublicBallot?.(record);return;}}
    try{await v334SubmitToSharedBackend(record,selected);}catch(err){alert(err?.message||'Could not submit this vote.');return;}
    data.ballots.push({id:`ballot-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,prepared:selected.prepared,evaluation:selected.evaluation,topics:selected.topics,source:window.HELLO_DIVISION_G_BALLOT_API?'public-shared':'public-local',sessionCode:data.ballotSessionCode,submittedAt:new Date().toISOString()});
    saveData();renderMeetingBallot(record);renderMeetingToolsMeetingSummary(record);renderMeetingBallotPublicSession(record);syncAgendaPresentationResults(record);
    document.getElementById('meetingPublicBallotForm')?.classList.add('hidden');document.getElementById('meetingPublicBallotSuccess')?.classList.add('active');
  };

  function v334OpenBallotFromURL(){
    let params;try{params=new URLSearchParams(location.search);}catch(_){return;}
    const session=params.get('ballot'),meetingId=params.get('meeting');if(!session||!meetingId)return;
    const store=typeof agendaStore==='function'?agendaStore():[];const record=(store||[]).find(r=>String(r.id)===String(meetingId));if(!record)return;
    const data=agendaMeetingToolData(record);if(String(data?.ballotSessionCode||'')!==String(session))return;
    try{selectCommunityAgendaMeeting(meetingId);}catch(_){ }
    document.documentElement.classList.add('meeting-ballot-public-mode');
    const open=()=>{try{window.renderMeetingPublicBallot?.(record);const o=document.getElementById('meetingPublicBallotOverlay');if(o){o.classList.add('open');o.setAttribute('aria-hidden','false');}}catch(e){console.warn('Could not open public ballot',e);}};
    setTimeout(open,120);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',v334OpenBallotFromURL,{once:true});else v334OpenBallotFromURL();
})();

/* ===== script hdg-hosted-ballot ===== */
(function(){
 'use strict';
 const categories={
  prepared:'Prepared Speaker',evaluation:'Evaluation',topics:'Table Topics'
 };
 const drafts=new Map();
 const working=new Set();
 const messages=new Map();

 function shareURL(token){
  const url=new URL('ballot.html',location.href);
  url.hash='vote='+token;
  return url.href;
 }
 function element(tag,text){
  const node=document.createElement(tag);
  node.textContent=text;
  return node;
 }
 function candidateChoices(record){
  return Object.fromEntries(Object.keys(categories).map(category=>[category,
   (meetingBallotCategoryCandidates(record,category)||[])
    .filter(candidate=>candidate.timing?.qualified!==false)
    .map(candidate=>({id:String(candidate.id),name:String(candidate.name)}))
  ]));
 }
 async function manage(record,action){
  if(!record||working.has(record.id))return;
  working.add(record.id);
  messages.set(record.id,'Contacting the ballot server…');
  window.renderMeetingBallotPublicSession(record);
  try{
   const isPublish=action==='publish';
   const state=await HDGCloud.manageBallot(record.id,action,
    isPublish?(record.clubName||'Toastmasters')+' ballot':undefined,
    isPublish?candidateChoices(record):undefined);
   drafts.set(record.id,state);
   messages.set(record.id,state?'':'Publish this meeting’s ballot to create its voting link.');
   return state;
  }catch(error){
   messages.set(record.id,error.message);
  }finally{
   working.delete(record.id);
   if(communityAgendaCurrentRecord()?.id===record.id)window.renderMeetingBallotPublicSession(record);
  }
 }
 window.meetingBallotPublish=()=>manage(communityAgendaCurrentRecord(),'publish');
 window.meetingBallotCloseVoting=()=>manage(communityAgendaCurrentRecord(),'close');
 window.meetingBallotOpenPublicPreview=function(){
  const record=communityAgendaCurrentRecord();
  if(!record)return;
  const state=drafts.get(record.id);
  if(state?.open){window.open(shareURL(state.token),'_blank','noopener');return;}
  messages.set(record.id,'Publish the ballot or refresh its link first.');
  window.renderMeetingBallotPublicSession(record);
 };
 window.renderMeetingBallotPublicSession=function(record){
  const host=document.getElementById('meetingBallotPublicSession');
  if(!host)return;
  if(!record){host.textContent='Select a meeting to publish its ballot.';return;}
  const state=drafts.get(record.id);
  const instructions='Publish the candidate names to a voting link. Anyone with the link or code can vote while it’s open.';
  const status=element('p',messages.get(record.id)||instructions);
  status.setAttribute('role','status');
  const refresh=element('button','Refresh link & tally');
  refresh.type='button';
  refresh.className='btn ghost';
  refresh.disabled=working.has(record.id);
  refresh.onclick=()=>manage(record,'status');
  host.replaceChildren(status,refresh);
  if(!state)return;
  const count=element('p',(state.open?'Voting open':'Voting closed')+' · '+state.responses+' online votes');
  host.append(count);
  if(state.open){
   const url=shareURL(state.token);
   const link=element('a','Open voting link');
   link.href=url;
   link.target='_blank';
   link.rel='noopener noreferrer';
   const copy=element('button','Copy voting link');
   copy.type='button';
   copy.className='btn ghost';
   copy.onclick=async()=>{
    try{await navigator.clipboard.writeText(url);status.textContent='Voting link copied.';}
    catch(_){window.prompt('Copy this voting link',url);}
   };
   const actions=document.createElement('div');
   actions.append(link,' ',copy);
   host.append(actions);
   const qr=document.createElement('div');
   qr.setAttribute('role','img');
   qr.setAttribute('aria-label','Scan to open the voting ballot');
   qr.style.cssText='width:max-content;background:white;padding:12px;margin-top:12px';
   try{
    if(window.QRCode){
     new window.QRCode(qr,{text:url,width:144,height:144,correctLevel:window.QRCode.CorrectLevel.M});
     qr.removeAttribute('title');
     host.append(qr);
    }
   }catch(_){/* Link and code remain available if the bundled QR generator fails. */}
   if(state.code){
    const code=element('strong',state.code);
    code.style.cssText='display:block;font:700 2rem ui-monospace,monospace;letter-spacing:.12em';
    host.append(element('p','Voting code'),code);
   }
  }
  const tally=document.createElement('details');
  tally.append(element('summary','Private online tally'));
  for(const [category,label] of Object.entries(categories)){
   tally.append(element('h4',label));
   const list=document.createElement('ul');
   for(const candidate of state.choices[category]){
    list.append(element('li',candidate.name+' · '+(state.counts[category]?.[candidate.id]||0)));
   }
   list.append(element('li','No favorite · '+(state.counts[category]?.['']||0)));
   tally.append(list);
  }
  host.append(tally);
 };
 // The published vote page uses its own server-backed form.
 window.meetingBallotSubmitPublic=window.meetingBallotOpenPublicPreview;

 // v659: votes cast on phones through the voting link count together with ballots entered on this device,
 // in the Ballot Counter's private results and in the result slides. Matched by candidate name, so a later
 // change to the candidate order cannot move votes to the wrong person. Disqualified speakers stay at zero.
 const norm=value=>String(value||'').toLowerCase().replace(/\s+/g,' ').trim();
 function linkCounts(record,category){
  const state=record&&drafts.get(record.id);
  if(!state)return null;
  const names=new Map((state.choices?.[category]||[]).map(choice=>[String(choice.id),choice.name]));
  const out=new Map();
  for(const [id,count] of Object.entries(state.counts?.[category]||{})){
   const name=names.get(String(id));
   if(id&&name)out.set(norm(name),(out.get(norm(name))||0)+Number(count||0));
  }
  return out;
 }
 const baseTally=window.meetingBallotTallyFor;
 if(typeof baseTally==='function'){
  window.meetingBallotTallyFor=function(record,category){
   const rows=baseTally.apply(this,arguments),extra=linkCounts(record,category);
   if(!extra||!extra.size)return rows;
   return rows.map(row=>{
    const add=row.timing?.qualified===false?0:(extra.get(norm(row.name))||0);
    return add?{...row,count:row.count+add,linkCount:add}:row;
   }).sort((a,b)=>{
    const aOut=a.timing?.qualified===false,bOut=b.timing?.qualified===false;
    if(aOut!==bOut)return aOut?1:-1;
    return b.count-a.count||String(a.name).localeCompare(String(b.name));
   });
  };
 }
 const baseCard=window.meetingBallotTallyCard;
 if(typeof baseCard==='function'){
  window.meetingBallotTallyCard=function(record){
   const html=baseCard.apply(this,arguments),state=record&&drafts.get(record.id);
   if(!state||!state.responses)return html;
   const here=agendaMeetingToolData(record)?.ballots?.length||0;
   return html.replace(/<strong>\d+ ballots entered<\/strong>/,
    '<strong>'+(here+state.responses)+' ballots entered</strong><small>'+here+' on this device · '+state.responses+' online</small>');
  };
 }
 let refreshing=false,rerendering=false;
 async function refreshLinkVotes(){
  const record=communityAgendaCurrentRecord();
  if(!record||refreshing||working.has(record.id)||!window.HDGCloud?.manageBallot)return;
  refreshing=true;
  try{
   const state=await HDGCloud.manageBallot(record.id,'status');
   if(state)drafts.set(record.id,state);else drafts.delete(record.id);
  }catch(_){return;}
  finally{refreshing=false;}
  if(communityAgendaCurrentRecord()?.id!==record.id)return;
  rerendering=true;
  try{
   if(typeof renderMeetingBallot==='function')renderMeetingBallot(record);
   try{if(typeof syncAgendaPresentationResults==='function')syncAgendaPresentationResults(record);}
   catch(error){console.warn('Result slides not refreshed',error);}
  }finally{rerendering=false;}
 }
 const baseToggle=window.meetingBallotTogglePrivateResults;
 if(typeof baseToggle==='function'){
  // Every ballot render re-applies this toggle, so refresh only when the panel goes from hidden to shown.
  window.meetingBallotTogglePrivateResults=function(show){
   const wasHidden=document.getElementById('meetingBallotResultsPrivate')?.hidden!==false;
   const out=baseToggle.apply(this,arguments);
   if(show&&wasHidden&&!rerendering)refreshLinkVotes();
   return out;
  };
 }
 // While the private results are open, pick up new phone votes every 10 seconds.
 setInterval(()=>{
  const panel=document.getElementById('meetingBallotResultsPrivate');
  if(panel&&!panel.hidden&&!document.hidden)refreshLinkVotes();
 },10000);
 // "Refresh link & tally" also updates the private results.
 const baseManage=manage;
 window.meetingBallotRefreshLinkVotes=refreshLinkVotes;
 const basePublic=window.renderMeetingBallotPublicSession;
 window.renderMeetingBallotPublicSession=function(record){
  basePublic.apply(this,arguments);
  const button=[...(document.getElementById('meetingBallotPublicSession')?.querySelectorAll('button')||[])].find(b=>b.textContent==='Refresh link & tally');
  if(button)button.onclick=async()=>{await baseManage(record,'status');refreshLinkVotes();};
 };
})();