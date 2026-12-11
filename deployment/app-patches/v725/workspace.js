(function(){
'use strict';

const byId=id=>document.getElementById(id);
const bar=byId('v725MeetingBar');
if(!bar)return;
const dialog=byId('v725TimerDialog');
const workspacePanels=new Set(['agenda','ttm','slides','meetingTools','poster']);
const meetingEntries=document.querySelectorAll('.community-tabs [data-community-panel="meetings"],.member-community-nav [data-member-community-panel="meetings"]');
const views={
  prepare:['agenda','prepare','agenda'],
  agenda:['agenda','prepare','agenda'],
  ttm:['ttm','prepare','ttm'],
  deck:['slides','prepare','deck'],
  run:['slides','run','present'],
  present:['slides','run','present'],
  timer:['meetingTools','run','timer'],
  return:['meetingTools','run','timer'],
  vote:['meetingTools','run','vote'],
  results:['meetingTools','results','results']
};
const defaults={agenda:views.agenda,ttm:views.ttm,slides:views.deck,meetingTools:views.timer,poster:['poster','prepare','poster']};
let view=defaults[activeCommunityPanel];
let requestedView=null;
let afterTimer=null;
let reviewSignature='';

function text(el,value){
  if(el.textContent!==value)el.textContent=value;
}
function refreshBar(){
  const record=communityAgendaCurrentRecord();
  const [,stage,tool]=view||[];
  bar.hidden=!view;
  const workspace=bar.parentElement;
  workspace.dataset.v725View=tool||'';
  workspace.classList.toggle('v725-no-meeting',!record);
  if(!view)return;

  text(byId('v725MeetingName'),record?.clubName||'Choose a meeting');
  text(byId('v725MeetingDetails'),record?[agendaPrettyDate(record.meetingDate),record.theme].filter(Boolean).join(' · '):'Select a saved meeting or start one in Agenda.');
  const roles=record&&stage==='prepare'?[['ttm','Table Topics Master'],['timer','Timer'],['ballotCounter','Ballot Counter']]
    .map(([key,label])=>[label,agendaMeetingPersonName(record.roles?.[key],record)])
    .filter(([,name])=>name).map(([label,name])=>label+' · '+name).join('  /  '):'';
  text(byId('v725MeetingRoles'),roles);
  bar.querySelectorAll('.v725-stages button,.v725-tools button').forEach(button=>{
    const action=button.dataset.v725Action;
    const isStage=button.closest('.v725-stages');
    if(action===(isStage?stage:tool))button.setAttribute('aria-current','step');
    else button.removeAttribute('aria-current');
    button.disabled=!record&& !['prepare','agenda'].includes(action);
  });
  bar.querySelectorAll('[data-v725-tools]').forEach(row=>{row.hidden=row.dataset.v725Tools!==stage;});
  const poster=bar.querySelector('[data-v725-action="poster"]');
  poster.hidden=stage!=='prepare';
  poster.disabled=!record?.clubNumber;
  refreshTimerShortcut();
}
function refreshTimerShortcut(){
  const timer=bar.querySelector('[data-v725-action="return"]');
  const {stopwatch,manual}=pendingTime();
  timer.hidden=!(stopwatch||manual)||view?.[2]==='timer';
}

const showPanel=window.showCommunityPanel;
window.showCommunityPanel=function(panel){
  if(panel==='meetings')panel='agenda';
  const next=requestedView||(view?.[0]===panel?view:defaults[panel]);
  if(view?.[2]!==next?.[2])meetingBallotTogglePrivateResults(false);
  view=workspacePanels.has(panel)?next:null;
  refreshBar();
  const result=showPanel.call(this,panel);
  const inMeetings=!!view&&panel!=='poster';
  meetingEntries.forEach(button=>{
    button.classList.toggle('active',inMeetings);
    if(inMeetings)button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  });
  if(view?.[2]==='vote')setBallotAdminView('setup');
  if(view?.[2]==='results')setBallotAdminView('results');
  if(panel==='poster')window.renderPosterGenerator(true);
  refreshBar();
  return result;
};

function route(action){
  if(action==='poster'){window.openCurrentMeetingPosterV725();return;}
  const target=views[action==='change'?'agenda':action];
  if(!target)return;
  requestedView=target;
  try{showCommunityPanel(target[0]);}
  finally{requestedView=null;}
  if(action==='change'){
    byId('v690Saved')?.scrollIntoView({block:'start',behavior:'smooth'});
    byId('agendaImportClub')?.focus({preventScroll:true});
  }
  if(action==='return')byId('meetingTimerScreen')?.scrollIntoView({block:'nearest'});
  if(action==='present')openClubPresentationMode();
}

function pendingTime(){
  return {
    stopwatch:meetingTimerState.running||meetingTimerState.elapsedMs>0,
    manual:!!byId('meetingTimerManualTime')?.value.trim()
  };
}
function confirmTimer(continueChange){
  const {stopwatch,manual}=pendingTime();
  if(!stopwatch&&!manual)return false;
  if(dialog.open)return true;
  afterTimer=continueChange;
  text(byId('v725TimerMessage'),stopwatch&&manual?
    'The stopwatch and manual entry both have unsaved times. Return to Timer to save them individually.' :
    'The current meeting has an unsaved time.');
  dialog.querySelector('[data-v725-timer="save"]').disabled=stopwatch&&manual;
  dialog.showModal();
  return true;
}

async function resolveTimer(action){
  if(action==='cancel'){afterTimer=null;dialog.close();route('return');return;}
  const record=communityAgendaCurrentRecord();
  if(action==='save'){
    const data=record&&agendaMeetingToolData(record,false);
    const oldId=data?.timerLog?.[0]?.id;
    const {manual}=pendingTime();
    if(manual)meetingTimerSaveManual();
    else meetingTimerRecord();
    const latest=record&&agendaMeetingToolData(record,false)?.timerLog?.[0]?.id;
    if(!latest||latest===oldId){
      text(byId('v725TimerMessage'),byId('meetingTimerManualStatus')?.textContent||'Return to Timer and check the selected person and time.');
      return;
    }
    if(await window.__HELLO_DIVISION_G_LAST_SAVE_PROMISE__===false){
      text(byId('v725TimerMessage'),'The time could not be saved. Return to Timer to review it.');
      return;
    }
  }else{
    meetingTimerReset();
    const input=byId('meetingTimerManualTime');
    if(input){input.value='';meetingTimerManualPreviewV475('');}
  }
  const change=afterTimer;
  afterTimer=null;
  dialog.close();
  refreshTimerShortcut();
  change?.();
}

dialog.addEventListener('click',async event=>{
  const button=event.target.closest('[data-v725-timer]');
  if(!button||dialog.dataset.saving)return;
  dialog.dataset.saving='true';
  try{await resolveTimer(button.dataset.v725Timer);}
  finally{delete dialog.dataset.saving;}
});
dialog.addEventListener('cancel',event=>{if(dialog.dataset.saving)event.preventDefault();});
bar.addEventListener('click',event=>{
  const button=event.target.closest('[data-v725-action]');
  if(button)route(button.dataset.v725Action);
});

const poster=window.posterMeetingV725;
const editor=document.createElement('section');
editor.className='v725-poster-editor';
editor.innerHTML=`
  <section id="v725PosterNotice" class="v725-poster-notice" hidden>
    <strong>Meeting details changed since this poster was prepared</strong>
    <button type="button" class="btn ghost compact" id="v725ReviewUpdates" aria-expanded="false" aria-controls="v725PosterReview">Review updates</button>
    <div id="v725PosterReview" hidden>
      <div id="v725PosterChanges"></div>
      <div class="v725-actions">
        <button type="button" class="btn primary compact" data-v725-poster-apply="update">Apply selected</button>
        <button type="button" class="btn ghost compact" data-v725-poster-apply="keep">Keep poster values for selected</button>
      </div>
    </div>
  </section>
  <details id="v725PosterSpeakers">
    <summary>Prepared speakers</summary>
    <div id="v725SpeakerRows"></div>
    <button type="button" class="btn ghost compact" id="v725AddSpeaker">Add speaker</button>
  </details>`;
byId('clubPosterMeetingSource').insertAdjacentElement('afterend',editor);
const review=byId('v725PosterReview');
const changes=byId('v725PosterChanges');
const rows=byId('v725SpeakerRows');
const speakerKeys=['name','title'];

function display(value){
  return Array.isArray(value)?value.map(row=>[row.name,row.title].filter(Boolean).join(' · ')).join(' / '):value;
}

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

function reviewPosterUpdates(){
  refreshPosterEditor();
  const button=byId('v725ReviewUpdates');
  if(byId('v725PosterNotice').hidden)return;
  review.hidden=false;
  button.setAttribute('aria-expanded','true');
  button.scrollIntoView({block:'nearest'});
  review.querySelector('input')?.focus({preventScroll:true});
}

function saveSpeakers(speakers){
  poster.setSpeakers(speakers);
  persistLocalState();
  window.posterRenderV483?.();
  refreshPosterEditor();
}
editor.addEventListener('input',event=>{
  if(!rows.contains(event.target))return;
  const speakers=[...rows.children].map(row=>{
    const [name,title]=row.querySelectorAll('input');
    return {name:name.value,title:title.value};
  });
  saveSpeakers(speakers);
});
editor.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button)return;
  if(button.id==='v725ReviewUpdates'){
    if(review.hidden)reviewPosterUpdates();
    else{review.hidden=true;button.setAttribute('aria-expanded','false');}
  }else if(button.dataset.v725PosterApply){
    const selected=[...changes.querySelectorAll('input:checked')].map(input=>input.value);
    if(selected.length)poster.apply(selected,button.dataset.v725PosterApply==='keep');
  }else if(button.id==='v725AddSpeaker'){
    saveSpeakers([...poster.speakers(),{name:'',title:''}]);
    rows.lastElementChild?.querySelector('input')?.focus();
  }else if(button.dataset.v725RemoveSpeaker!==undefined){
    saveSpeakers(poster.speakers().filter((_,i)=>i!==Number(button.dataset.v725RemoveSpeaker)));
    byId('v725AddSpeaker').focus();
  }
});

const renderPoster=window.renderPosterGenerator;
window.renderPosterGenerator=function(){
  const result=renderPoster.apply(this,arguments);
  refreshPosterEditor();
  return result;
};
const renderAgenda=window.renderCommunityAgendaRecord;
window.renderCommunityAgendaRecord=function(){
  const result=renderAgenda.apply(this,arguments);
  refreshBar();
  return result;
};
const updateTimer=window.updateMeetingTimerDisplay;
window.updateMeetingTimerDisplay=function(){
  const result=updateTimer.apply(this,arguments);
  refreshTimerShortcut();
  return result;
};
byId('meetingTimerManualTime')?.addEventListener('input',refreshTimerShortcut);
window.hdgV725={confirmTimer,reviewPosterUpdates};
refreshBar();
})();
