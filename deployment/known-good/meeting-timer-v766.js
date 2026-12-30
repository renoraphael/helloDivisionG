/* Known-good meeting timer code, taken from the v766 leader app (30 Dec 2026), when it worked.
 * Restore from here if a later version breaks it. Pieces are in the order they appear in the app:
 * top-level functions and the app's named <script> blocks.
 * Changed for the public repository: embedded pictures are replaced by REMOVED_IMAGE, saved
 * officer details and emails are removed, and people's names are made up. Put those back from
 * the app when restoring. */

/* ===== function agendaTimerReportMinutes ===== */
function agendaTimerReportMinutes(record){const v=agendaPrintValue(record?.roles?.timer);return v&&!agendaIsPlaceholder(v)?1:0;}

/* ===== function agendaBtcTimer ===== */
function agendaBtcTimer(name){
  return agendaBtcRow('',`<div class="btc-timer-line"><span>Timer's Report</span></div>`,agendaSafeValue(name,''),{className:'btc-timer-row'});
}

/* ===== function agendaTimeRangeDisplayV415 ===== */
function agendaTimeRangeDisplayV415(v){return String(v||'').replace(/\bminutes\b/gi,'mins');}

/* ===== function timerParseClock ===== */
function timerParseClock(value){
  const s=String(value||'').trim();if(!s)return 0;
  if(/^\d+(?:\.\d+)?$/.test(s))return Math.round(parseFloat(s)*60);
  const m=s.match(/^(\d+):([0-5]?\d)$/);if(m)return Number(m[1])*60+Number(m[2]);
  return 0;
}

/* ===== function timerFormat ===== */
function timerFormat(seconds){
  seconds=Math.max(0,Math.floor(seconds||0));return `${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;
}

/* ===== function timerThresholdsFromRange ===== */
function timerThresholdsFromRange(value){
  const nums=(String(value||'').match(/\d+(?:\.\d+)?/g)||[]).map(Number);
  if(nums.length>=2){const green=Math.round(nums[0]*60),red=Math.round(nums[1]*60),yellow=Math.round((green+red)/2);return {green,yellow,red};}
  return {green:300,yellow:360,red:420};
}

/* ===== function meetingTimerPresets ===== */
function meetingTimerPresets(record){
  const list=[];(record?.speakers||[]).forEach((s,i)=>{
    if(!agendaPrintValue(s.name))return;
    const project=projectCatalogEntry(s.pathway||'',s.projectNum||'',s.projectName||'');
    if(project&&project.timer===null&&!String(s.time||'').match(/\d+\s*[-–—]\s*\d+/))return;
    const t=project?.timer||timerThresholdsFromRange(s.time);
    const ref=project?.timerReference?` · ${project.timerReference}`:'';
    list.push({id:`speaker:${i}`,label:`${agendaMeetingPersonName(s.name,record)||s.name} · ${agendaPrintValue(s.time)||'5–7 min'}${ref}`,...t});
  });
  return [...list,
    {id:'prepared',label:'Prepared speech · 5–7 min',green:300,yellow:360,red:420},
    {id:'icebreaker',label:'Ice Breaker · 4–6 min',green:240,yellow:300,red:360},
    {id:'evaluation',label:'Speech evaluation · 2–3 min',green:120,yellow:150,red:180},
    {id:'tabletopics',label:'Table Topics · 1–2 min',green:60,yellow:90,red:120},
    {id:'ge',label:'General Evaluator report · 4–5 min',green:240,yellow:270,red:300},
    {id:'custom',label:'Custom timing',green:300,yellow:360,red:420}
  ];
}

/* ===== function meetingTimerCandidates ===== */
function meetingTimerCandidates(record){
  const out=[];const add=(value,label)=>{const n=agendaMeetingPersonName(value,record)||agendaPrintValue(value);if(n&&!out.some(x=>normalized(x.name)===normalized(n)))out.push({name:n,label:label||n});};
  (record?.speakers||[]).forEach(s=>add(s.name,`Speaker · ${agendaMeetingPersonName(s.name,record)||s.name}`));
  (record?.speakers||[]).forEach(s=>add(s.evaluator,`Evaluator · ${agendaMeetingPersonName(s.evaluator,record)||s.evaluator}`));
  add(record?.roles?.ttm,'Table Topics Master');add(record?.roles?.ge,'General Evaluator');add(record?.roles?.grammarian,'Grammarian');add(record?.roles?.ahCounter,'Ah Counter');
  return out;
}

/* ===== function meetingTimerResetState ===== */
function meetingTimerResetState(record){
  if(meetingTimerInterval){clearInterval(meetingTimerInterval);meetingTimerInterval=null;}
  meetingTimerState={recordId:record?.id||'',running:false,elapsedMs:0,startedAt:0,green:300,yellow:360,red:420,preset:'prepared'};
}

/* ===== function meetingTimerElapsed ===== */
function meetingTimerElapsed(){return meetingTimerState.elapsedMs+(meetingTimerState.running?Date.now()-meetingTimerState.startedAt:0);}

/* ===== function meetingTimerStage ===== */
function meetingTimerStage(seconds){
  if(seconds>=meetingTimerState.red)return seconds>meetingTimerState.red+30?{key:'overtime',label:'OVERTIME'}:{key:'red',label:'RED'};
  if(seconds>=meetingTimerState.yellow)return {key:'yellow',label:'YELLOW'};
  if(seconds>=meetingTimerState.green)return {key:'green',label:'GREEN'};
  return {key:'neutral',label:'TIMING'};
}

/* ===== function updateMeetingTimerDisplay ===== */
function updateMeetingTimerDisplay(){
  const screen=$('meetingTimerScreen'),clock=$('meetingTimerClock'),stage=$('meetingTimerStage'),range=$('meetingTimerRange'),start=$('meetingTimerStart');if(!screen||!clock||!stage)return;
  const seconds=meetingTimerElapsed()/1000,st=meetingTimerStage(seconds);
  screen.className=`meeting-timer-screen state-${st.key}`;clock.textContent=timerFormat(seconds);stage.textContent=meetingTimerState.running?st.label:'READY · '+st.label;
  if(range)range.textContent=`Green ${timerFormat(meetingTimerState.green)} · Yellow ${timerFormat(meetingTimerState.yellow)} · Red ${timerFormat(meetingTimerState.red)}`;
  if(start)start.textContent=meetingTimerState.running?'Pause':'Start';
}

/* ===== function meetingTimerPresetChanged ===== */
function meetingTimerPresetChanged(value){
  const record=communityAgendaCurrentRecord();const p=meetingTimerPresets(record).find(x=>x.id===value)||meetingTimerPresets(record).find(x=>x.id==='prepared');if(!p)return;
  meetingTimerState.preset=p.id;meetingTimerState.green=p.green;meetingTimerState.yellow=p.yellow;meetingTimerState.red=p.red;
  const g=$('meetingTimerGreen'),y=$('meetingTimerYellow'),r=$('meetingTimerRed');if(g)g.value=timerFormat(p.green);if(y)y.value=timerFormat(p.yellow);if(r)r.value=timerFormat(p.red);updateMeetingTimerDisplay();
}

/* ===== function meetingTimerPersonChanged ===== */
function meetingTimerPersonChanged(){
  const sel=$('meetingTimerPerson'),preset=$('meetingTimerPreset');if(!sel||!preset)return;
  const speakerIndex=sel.selectedOptions?.[0]?.dataset?.speakerIndex;if(speakerIndex!==undefined&&speakerIndex!==''){const id=`speaker:${speakerIndex}`;if([...preset.options].some(o=>o.value===id)){preset.value=id;meetingTimerPresetChanged(id);}}
}

/* ===== function meetingTimerCustomChanged ===== */
function meetingTimerCustomChanged(){
  meetingTimerState.preset='custom';meetingTimerState.green=timerParseClock($('meetingTimerGreen')?.value);meetingTimerState.yellow=timerParseClock($('meetingTimerYellow')?.value);meetingTimerState.red=timerParseClock($('meetingTimerRed')?.value);
  const preset=$('meetingTimerPreset');if(preset)preset.value='custom';updateMeetingTimerDisplay();
}

/* ===== function meetingTimerToggle ===== */
function meetingTimerToggle(){
  if(meetingTimerState.running){meetingTimerState.elapsedMs+=Date.now()-meetingTimerState.startedAt;meetingTimerState.running=false;if(meetingTimerInterval){clearInterval(meetingTimerInterval);meetingTimerInterval=null;}}
  else{meetingTimerState.startedAt=Date.now();meetingTimerState.running=true;if(meetingTimerInterval)clearInterval(meetingTimerInterval);meetingTimerInterval=setInterval(updateMeetingTimerDisplay,200);}
  updateMeetingTimerDisplay();
}

/* ===== function meetingTimerReset ===== */
function meetingTimerReset(){const record=communityAgendaCurrentRecord();const preset=meetingTimerState.preset;const thresholds={green:meetingTimerState.green,yellow:meetingTimerState.yellow,red:meetingTimerState.red};meetingTimerResetState(record);meetingTimerState.preset=preset;Object.assign(meetingTimerState,thresholds);updateMeetingTimerDisplay();}

/* ===== function meetingTimerRecord ===== */
function meetingTimerRecord(){
  const record=communityAgendaCurrentRecord();if(!record)return;const data=agendaMeetingToolData(record);const seconds=Math.round(meetingTimerElapsed()/1000);const st=meetingTimerStage(seconds);const person=$('meetingTimerPerson')?.value||'Unassigned';const preset=$('meetingTimerPreset')?.selectedOptions?.[0]?.textContent||'Custom';
  data.timerLog.unshift({id:`time-${Date.now()}`,person,preset,seconds,stage:st.key,recordedAt:new Date().toISOString()});data.timerLog=data.timerLog.slice(0,30);saveData();renderMeetingTimerLog(record);renderMeetingToolsMeetingSummary(record);
}

/* ===== function renderMeetingTimerLog ===== */
function renderMeetingTimerLog(record){
  const el=$('meetingTimerLog');if(!el)return;const rows=agendaMeetingToolData(record,false)?.timerLog||[];
  el.innerHTML=rows.length?rows.slice(0,6).map(x=>`<div class="timer-log-row"><strong>${esc(x.person)}</strong><span>${timerFormat(x.seconds)}</span><em class="${esc(x.stage)}">${esc(x.stage)}</em></div>`).join(''):'<div class="small">Recorded times will appear here.</div>';
}

/* ===== script v320-smart-timer-ballot-script ===== */
/* v320 — agenda-linked smart timer + automatic qualification for Ballot Counter */
(function(){
  let smartTimerCategory='prepared';
  const baseAgendaMeetingToolData=agendaMeetingToolData;
  agendaMeetingToolData=function(record,create=true){
    const data=baseAgendaMeetingToolData(record,create);
    if(data){
      if(!data.manualCandidates||typeof data.manualCandidates!=='object')data.manualCandidates={prepared:[],evaluation:[],topics:[]};
      ['prepared','evaluation','topics'].forEach(k=>{if(!Array.isArray(data.manualCandidates[k]))data.manualCandidates[k]=[];});
    }
    return data;
  };

  function smartTimerDisplayName(value,record){return agendaMeetingPersonName(value,record)||agendaPrintValue(value)||'';}
  function smartTimerThresholdsForSpeaker(s){
    const project=projectCatalogEntry(s?.pathway||'',s?.projectNum||'',s?.projectName||'');
    if(project?.timer&&typeof project.timer==='object')return {...project.timer};
    return timerThresholdsFromRange(s?.time||'5-7');
  }
  function smartTimerQualification(category,seconds,green,red){
    const min=category==='topics'?60:Math.max(0,Math.round((green||0)-30));
    const max=category==='topics'?150:Math.round((red||0)+30);
    const qualified=seconds>=min&&seconds<=max;
    return {qualified,min,max,reason:qualified?'Qualified':seconds<min?'Too short':'Over time'};
  }
  function smartTimerLatestLog(record,item){
    const logs=agendaMeetingToolData(record,false)?.timerLog||[];
    const name=normalized(item?.name||'');
    return logs.find(x=>{
      if(item?.candidateId&&x.candidateId===item.candidateId&&x.category===item.category)return true;
      return x.category===item?.category&&name&&normalized(x.person||'')===name;
    })||null;
  }
  function smartTimerStatusFor(record,item){
    const log=smartTimerLatestLog(record,item);
    if(!log)return {key:'pending',label:'Not timed'};
    const q=typeof log.qualified==='boolean'?{qualified:log.qualified,reason:log.qualificationReason||''}:smartTimerQualification(item.category,Number(log.seconds)||0,Number(log.green)||item.green,Number(log.red)||item.red);
    return {key:q.qualified?'qualified':'disqualified',label:q.qualified?'Qualified':(q.reason||'Disqualified'),seconds:Number(log.seconds)||0};
  }
  function smartTimerItems(record,category=smartTimerCategory){
    const out=[];
    if(!record)return out;
    if(category==='prepared'){
      (record.speakers||[]).forEach((s,i)=>{
        if(!agendaPrintValue(s.name))return;
        const t=smartTimerThresholdsForSpeaker(s);
        out.push({id:`prepared:${i}`,category:'prepared',candidateId:`p${i}`,name:smartTimerDisplayName(s.name,record),detail:[s.projectNum,s.projectName||s.title].filter(Boolean).join(' · '),...t});
      });
    } else if(category==='evaluation'){
      (record.speakers||[]).forEach((s,i)=>{
        if(!agendaPrintValue(s.evaluator))return;
        out.push({id:`evaluation:${i}`,category:'evaluation',candidateId:`e${i}`,name:smartTimerDisplayName(s.evaluator,record),detail:`Evaluating ${smartTimerDisplayName(s.name,record)||'speaker'}`,green:120,yellow:150,red:180});
      });
    } else if(category==='topics'){
      const topics=agendaMeetingToolData(record)?.topics||[];
      topics.forEach((name,i)=>out.push({id:`topics:${i}`,category:'topics',candidateId:`t${i}`,name,detail:'Table Topics',green:60,yellow:90,red:120}));
    } else {
      const edu=record.education;if(edu&&agendaPrintValue(edu.speaker)){
        window.educationSessionDefaultsV584?.(edu);
        const timing=timerThresholdsFromRange(edu.time||'10-15');
        out.push({id:'other:education',category:'other',candidateId:'education',name:smartTimerDisplayName(edu.speaker,record),detail:edu.title||'Education Session',...timing});
      }
      const roles=[['ge','General Evaluator',240,270,300],['grammarian','Grammarian',120,150,180],['ahCounter','Ah Counter',120,150,180]];
      roles.forEach(([key,label,green,yellow,red])=>{const value=record.roles?.[key];if(value&&!agendaIsPlaceholder(value))out.push({id:`other:${key}`,category:'other',candidateId:'',name:smartTimerDisplayName(value,record),detail:label,green,yellow,red});});
    }
    return out;
  }
  function smartTimerSelectedItem(record){
    const all=['prepared','evaluation','topics','other'].flatMap(c=>smartTimerItems(record,c));
    return all.find(x=>x.id===meetingTimerState.selectionId)||null;
  }
  function smartTimerApplyItem(item,record){
    if(!item)return;
    if(meetingTimerState.recordId!==record.id)meetingTimerResetState(record);
    meetingTimerState.selectionId=item.id;
    meetingTimerState.category=item.category;
    meetingTimerState.candidateId=item.candidateId||'';
    meetingTimerState.person=item.name||'';
    meetingTimerState.selectionDetail=item.detail||'';
    meetingTimerState.green=item.green;meetingTimerState.yellow=item.yellow;meetingTimerState.red=item.red;
    meetingTimerState.preset=item.id;
    const g=$('meetingTimerGreen'),y=$('meetingTimerYellow'),r=$('meetingTimerRed');if(g)g.value=timerFormat(item.green);if(y)y.value=timerFormat(item.yellow);if(r)r.value=timerFormat(item.red);
    updateMeetingTimerDisplay();renderSmartTimerPicker(record);
  }
  window.smartTimerSelect=function(id){
    const record=communityAgendaCurrentRecord();if(!record)return;
    const item=['prepared','evaluation','topics','other'].flatMap(c=>smartTimerItems(record,c)).find(x=>x.id===id);if(item)smartTimerApplyItem(item,record);
  };
  window.smartTimerSetCategory=function(category){
    smartTimerCategory=['prepared','evaluation','topics','other'].includes(category)?category:'prepared';
    document.querySelectorAll('[data-smart-timer-category]').forEach(b=>b.classList.toggle('active',b.dataset.smartTimerCategory===smartTimerCategory));
    const manual=$('smartTimerTopicsManual');if(manual)manual.hidden=smartTimerCategory!=='topics';
    renderSmartTimerPicker(communityAgendaCurrentRecord());
  };
  window.smartTimerTopicNameChanged=function(value){
    if(smartTimerCategory!=='topics')return;
    const record=communityAgendaCurrentRecord();if(!record)return;
    if(meetingTimerState.recordId!==record.id)meetingTimerResetState(record);
    meetingTimerState.person=String(value||'').trim();meetingTimerState.category='topics';meetingTimerState.candidateId='';meetingTimerState.selectionId='topics:manual';meetingTimerState.selectionDetail='Table Topics';meetingTimerState.green=60;meetingTimerState.yellow=90;meetingTimerState.red=120;
    const g=$('meetingTimerGreen'),y=$('meetingTimerYellow'),r=$('meetingTimerRed');if(g)g.value='01:00';if(y)y.value='01:30';if(r)r.value='02:00';updateMeetingTimerDisplay();renderSmartTimerSelectionSummary(communityAgendaCurrentRecord());
  };
  window.smartTimerUseTopicName=function(){const input=$('smartTimerTopicName');if(input)smartTimerTopicNameChanged(input.value);};
  function renderSmartTimerSelectionSummary(record){
    const el=$('smartTimerSelectionSummary');if(!el)return;
    const item=smartTimerSelectedItem(record);const person=meetingTimerState.person||item?.name||'';
    const manualPerson=$('meetingTimerManualPerson');
    if(manualPerson)manualPerson.textContent=person?`Record time for ${person}${meetingTimerState.selectionDetail?' · '+meetingTimerState.selectionDetail:''}`:'Choose a person above.';
    const form=$('meetingTimerManualForm');
    if(form&&form.dataset.personKey!==`${record?.id}:${meetingTimerState.selectionId}:${person}`){
      form.dataset.personKey=`${record?.id}:${meetingTimerState.selectionId}:${person}`;
      $('meetingTimerManualTime').value='';$('meetingTimerManualPreview').textContent='715 → 7:15';
      $('meetingTimerManualStatus').textContent='Uses the selected person’s timing rules and updates ballot eligibility.';
    }
    if(!person){el.innerHTML='Choose a person to load timing.';return;}
    el.innerHTML=`<strong>${esc(person)}</strong>${meetingTimerState.selectionDetail?` <span>· ${esc(meetingTimerState.selectionDetail)}</span>`:''}`;
  }
  function renderSmartTimerPicker(record){
    const el=$('smartTimerPicker');if(!el)return;
    document.querySelectorAll('[data-smart-timer-category]').forEach(b=>b.classList.toggle('active',b.dataset.smartTimerCategory===smartTimerCategory));
    const manual=$('smartTimerTopicsManual');if(manual)manual.hidden=smartTimerCategory!=='topics';
    const items=smartTimerItems(record,smartTimerCategory);
    if(!record){el.innerHTML='<div class="smart-timer-empty">Select a meeting first.</div>';renderSmartTimerSelectionSummary(record);return;}
    if(!items.length){el.innerHTML=`<div class="smart-timer-empty">${smartTimerCategory==='topics'?'Type the Table Topics speaker name below.':'No agenda-linked people in this category.'}</div>`;renderSmartTimerSelectionSummary(record);return;}
    el.innerHTML=items.map(item=>{const status=smartTimerStatusFor(record,item);return `<button type="button" class="smart-timer-person ${meetingTimerState.selectionId===item.id?'active':''}" onclick="smartTimerSelect('${esc(item.id)}')"><span><strong>${esc(item.name)}</strong><small>${esc(item.detail||'Timed segment')}</small></span><span class="smart-timer-time"><b>${timerFormat(item.green)}–${timerFormat(item.red)}</b><em class="timing-status ${status.key}">${esc(status.label)}${status.seconds!==undefined?` · ${timerFormat(status.seconds)}`:''}</em></span></button>`;}).join('');
    renderSmartTimerSelectionSummary(record);
  }

  const baseMeetingTimerResetState=meetingTimerResetState;
  meetingTimerResetState=function(record){
    baseMeetingTimerResetState(record);
    meetingTimerState.selectionId='';meetingTimerState.category='';meetingTimerState.candidateId='';meetingTimerState.person='';meetingTimerState.selectionDetail='';
  };
  const baseUpdateMeetingTimerDisplay=updateMeetingTimerDisplay;
  updateMeetingTimerDisplay=function(){
    baseUpdateMeetingTimerDisplay();
    const range=$('meetingTimerRange');
    if(range){const cat=meetingTimerState.category||'prepared';const q=smartTimerQualification(cat,0,meetingTimerState.green,meetingTimerState.red);range.textContent=`Green ${timerFormat(meetingTimerState.green)} · Yellow ${timerFormat(meetingTimerState.yellow)} · Red ${timerFormat(meetingTimerState.red)} · Qualified ${timerFormat(q.min)}–${timerFormat(q.max)}`;}
  };
  const baseMeetingTimerToggle=meetingTimerToggle;
  meetingTimerToggle=function(){
    const record=communityAgendaCurrentRecord();
    if(!meetingTimerState.person){const el=$('smartTimerSelectionSummary');if(el)el.innerHTML='<strong>Select a person first.</strong> The timer needs a name so the result can flow to Ballot Counter.';return;}
    baseMeetingTimerToggle();
  };
  meetingTimerRecord=function(){
    const record=communityAgendaCurrentRecord();if(!record)return;
    if(!meetingTimerState.person){renderSmartTimerSelectionSummary(record);return;}
    if(meetingTimerState.running){meetingTimerState.elapsedMs+=Date.now()-meetingTimerState.startedAt;meetingTimerState.running=false;if(meetingTimerInterval){clearInterval(meetingTimerInterval);meetingTimerInterval=null;}}
    const data=agendaMeetingToolData(record);const seconds=Math.round(meetingTimerElapsed()/1000);
    let category=meetingTimerState.category||'other';let person=meetingTimerState.person;let candidateId=meetingTimerState.candidateId||'';
    if(category==='topics'){
      person=String($('smartTimerTopicName')?.value||person||'').trim();if(!person)return;
      if(!(data.topics||[]).some(x=>normalized(x)===normalized(person))){data.topics.push(person);}
      const idx=data.topics.findIndex(x=>normalized(x)===normalized(person));candidateId=`t${idx}`;meetingTimerState.candidateId=candidateId;
    }
    const q=smartTimerQualification(category,seconds,meetingTimerState.green,meetingTimerState.red);const st=meetingTimerStage(seconds);
    data.timerLog.unshift({id:`time-${Date.now()}`,person,category,candidateId,preset:meetingTimerState.selectionDetail||meetingTimerState.preset||'Timed segment',green:meetingTimerState.green,yellow:meetingTimerState.yellow,red:meetingTimerState.red,seconds,stage:st.key,qualified:q.qualified,qualificationMin:q.min,qualificationMax:q.max,qualificationReason:q.reason,recordedAt:new Date().toISOString()});
    data.timerLog=data.timerLog.slice(0,100);saveData();
    meetingTimerState.elapsedMs=0;meetingTimerState.startedAt=0;updateMeetingTimerDisplay();renderMeetingTimerLog(record);renderSmartTimerPicker(record);renderMeetingBallot(record);renderMeetingToolsMeetingSummary(record);syncAgendaPresentationResults(record);
  };
  function meetingTimerManualParseV475(value){
    const raw=String(value||'').trim();
    if(!/^(?:\d{1,5}|\d{1,3}:\d{2})$/.test(raw))return null;
    const parts=raw.includes(':')?raw.split(':'):[raw.length>2?raw.slice(0,-2):'0',raw.slice(-2)];
    const minutes=Number(parts[0]),seconds=Number(parts[1]);
    return seconds<60?minutes*60+seconds:null;
  }
  window.meetingTimerManualPreviewV475=function(value){
    const el=$('meetingTimerManualPreview');if(!el)return;
    const seconds=meetingTimerManualParseV475(value);
    el.textContent=!String(value||'').trim()?'715 → 7:15':seconds===null?'Seconds must be 00–59':timerFormat(seconds);
  };
  window.meetingTimerSaveManual=function(){
    const record=communityAgendaCurrentRecord(),status=$('meetingTimerManualStatus');
    const tell=message=>{if(status)status.textContent=message;};
    if(!record)return tell('Select a meeting first.');
    if(meetingTimerState.recordId!==record.id)return tell('Select a person for this meeting first.');
    const person=String(meetingTimerState.person||'').trim();
    if(!person)return tell('Select a person above, or enter a Table Topics speaker name.');
    const seconds=meetingTimerManualParseV475($('meetingTimerManualTime')?.value);
    if(seconds===null)return tell('Enter a time such as 715 for 7:15. Seconds must be 00–59.');
    if(seconds<=0)return tell('Enter a time greater than zero.');
    const data=agendaMeetingToolData(record),category=meetingTimerState.category||'other';
    let candidateId=meetingTimerState.candidateId||'';
    if(category==='topics'){
      if(!Array.isArray(data.topics))data.topics=[];
      let idx=data.topics.findIndex(name=>normalized(name)===normalized(person));
      if(idx<0){idx=data.topics.length;data.topics.push(person);}candidateId=`t${idx}`;
    }
    const green=meetingTimerState.green,yellow=meetingTimerState.yellow,red=meetingTimerState.red;
    const q=smartTimerQualification(category,seconds,green,red);
    const entry={id:`time-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,person,category,candidateId,preset:meetingTimerState.selectionDetail||'Manual time',green,yellow,red,seconds,stage:seconds>=red?'red':seconds>=yellow?'yellow':seconds>=green?'green':'ready',qualified:q.qualified,qualificationMin:q.min,qualificationMax:q.max,qualificationReason:q.reason,source:'manual',recordedAt:new Date().toISOString()};
    data.timerLog.unshift(entry);data.timerLog=data.timerLog.slice(0,100);
    db.updated=new Date().toISOString();
    if(persistLocalState()===false){tell('Could not save this time. Check the storage notice and retry.');return;}
    const committed=window.__HELLO_DIVISION_G_LAST_SAVE_PROMISE__;
    if(committed)Promise.resolve(committed).then(ok=>{if(ok===false)tell('The time is in memory but could not be saved. Check the storage notice.');});
    renderMeetingTimerLog(record);renderSmartTimerPicker(record);renderMeetingBallot(record);renderMeetingToolsMeetingSummary(record);syncAgendaPresentationResults(record);
    $('meetingTimerManualTime').value='';$('meetingTimerManualPreview').textContent='715 → 7:15';
    tell(`Saved ${timerFormat(seconds)} for ${person} · ${q.reason}.`);
  };
  meetingTimerReset=function(){
    if(meetingTimerInterval){clearInterval(meetingTimerInterval);meetingTimerInterval=null;}
    meetingTimerState.running=false;meetingTimerState.elapsedMs=0;meetingTimerState.startedAt=0;updateMeetingTimerDisplay();
  };
  /* v745: timer results board. Reads the existing timerLog; scheduled people come from smartTimerItems. */
  const V745_GROUPS=[['prepared','Prepared speeches'],['evaluation','Evaluations'],['topics','Table Topics'],['other','Other']];
  let v745Rows=[],v745Sel='';
  const v745T=s=>{s=Math.max(0,Math.round(Number(s)||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
  const v745Mins=s=>String(Math.round(s/6)/10).replace(/\.0$/,'');
  function v745Row(cat,item,log){
    const green=Number(log?.green)||item.green,red=Number(log?.red)||item.red;
    const q0=smartTimerQualification(cat,Number(log?.seconds)||0,green,red);
    const min=Number(log?.qualificationMin)>=0&&log&&log.qualificationMin!==undefined?Number(log.qualificationMin):q0.min,max=log&&Number(log.qualificationMax)>0?Number(log.qualificationMax):q0.max;
    let state='none',seconds=null;
    if(log){seconds=Number(log.seconds)||0;const ok=typeof log.qualified==='boolean'?log.qualified:(seconds>=min&&seconds<=max);state=ok?'ok':(seconds<min?'short':'over');}
    const start=0,end=max+30,span=Math.max(1,end-start),at=s=>Math.max(0,Math.min(100,(s-start)/span*100));
    return {category:cat,item,name:item.name,label:item.detail||'',range:`${v745Mins(item.green)}–${v745Mins(item.red)} min`,seconds,state,
      fill:seconds===null?0:at(seconds),tickMin:at(min),tickMax:at(max)};
  }
  function v745Collect(record){
    const logs=agendaMeetingToolData(record,false)?.timerLog||[],used=new Set(),rows=[];
    V745_GROUPS.forEach(([cat])=>{smartTimerItems(record,cat).forEach(item=>{const log=smartTimerLatestLog(record,item);if(cat==='other'&&!log)return;if(log)used.add(log.id);rows.push(v745Row(cat,item,log));});});
    const seen=new Set();
    logs.forEach(log=>{
      if(used.has(log.id))return;const cat=['prepared','evaluation','topics'].includes(log.category)?log.category:'other',key=cat+'|'+normalized(log.person||'');
      if(seen.has(key)||rows.some(r=>r.category===cat&&normalized(r.name)===normalized(log.person||'')))return;seen.add(key);
      rows.push(v745Row(cat,{id:'adhoc:'+key,category:cat,candidateId:log.candidateId||'',name:log.person||'Unnamed',detail:log.preset&&log.preset!=='Manual time'?log.preset:'Not on the agenda',green:Number(log.green)||300,yellow:Number(log.yellow)||360,red:Number(log.red)||420,adhoc:true},log));
    });
    return rows;
  }
  const V745_LABEL={ok:'Qualified',short:'Too short',over:'Over time',none:'Not timed'};
  function v745RowHTML(r,i,clickable){
    return `<div class="v745-row st-${r.state}${clickable&&v745Sel===r.item.id?' sel':''}"${clickable?` role="button" tabindex="0" onclick="v745BoardPick(${i})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();v745BoardPick(${i})}"`:''} data-state="${r.state}"><div class="v745-name"><strong>${esc(r.name)}</strong><small class="v745-sub">${esc([r.label,r.range].filter(Boolean).join(' · '))}</small></div><div class="v745-label" title="${esc(r.label)}">${esc(r.label)}</div><div class="v745-range">${esc(r.range)}</div><div class="v745-time">${r.seconds===null?'–':v745T(r.seconds)}</div><span class="v745-pill">${V745_LABEL[r.state]}</span><div class="v745-bar" aria-hidden="true"><i style="width:${r.fill.toFixed(1)}%"></i><b style="left:${r.tickMin.toFixed(1)}%"></b><b style="left:${r.tickMax.toFixed(1)}%"></b></div></div>`;
  }
  function v745Chips(rows){
    const n=s=>rows.filter(r=>r.state===s).length,timed=rows.filter(r=>r.state!=='none').length;
    return `<span class="v745-chip">${timed} of ${rows.length} timed</span><span class="v745-chip ok">${n('ok')} qualified</span>${n('short')?`<span class="v745-chip short">${n('short')} too short</span>`:''}${n('over')?`<span class="v745-chip over">${n('over')} over time</span>`:''}`;
  }
  function v745Groups(rows,clickable){
    return V745_GROUPS.map(([cat,title])=>{const part=rows.map((r,i)=>[r,i]).filter(([r])=>r.category===cat);return part.length?`<div class="v745-gh">${esc(title)}</div>${part.map(([r,i])=>v745RowHTML(r,i,clickable)).join('')}`:'';}).join('');
  }
  renderMeetingTimerLog=function(record){
    const el=$('meetingTimerLog');
    v745Rows=record?v745Collect(record):[];
    if(el){el.innerHTML=v745Rows.length?`<div class="v745-head"><div class="v745-chips">${v745Chips(v745Rows)}</div><button class="btn ghost" type="button" onclick="v745TimerReport()">Timer’s report</button></div>${v745Groups(v745Rows,true)}`:'<div class="v745-empty">People from the agenda will appear here, ready to be timed.</div>';}
    if($('v745-report'))v745PaintReport(record);
  };
  window.v745BoardPick=function(i){
    const r=v745Rows[i],record=communityAgendaCurrentRecord();if(!r||!record)return;
    smartTimerSetCategory(r.category);
    if(r.item.adhoc&&r.category==='topics'){const inp=$('smartTimerTopicName');if(inp)inp.value=r.name;smartTimerTopicNameChanged(r.name);}
    else smartTimerApplyItem(r.item,record);
    v745Sel=r.item.id;renderMeetingTimerLog(record);
    const t=$('meetingTimerManualTime');if(t){try{t.scrollIntoView({block:'nearest',behavior:'smooth'});t.focus({preventScroll:true});}catch(_){}}
  };
  /* Timer's report: full screen, large type, for reading aloud. Keeps the screen awake while it is open. */
  let v745Lock=null;
  async function v745Wake(on){try{if(on&&'wakeLock' in navigator&&!v745Lock&&document.visibilityState==='visible'){v745Lock=await navigator.wakeLock.request('screen');v745Lock.addEventListener('release',()=>{v745Lock=null;});}else if(!on&&v745Lock){const l=v745Lock;v745Lock=null;await l.release();}}catch(_){}}
  function v745PaintReport(record){
    const o=$('v745-report');if(!o||!record)return;
    const rows=v745Collect(record);
    o.querySelector('.v745-body').innerHTML=`<div class="v745-rh"><div><h2>Timer’s report</h2><div class="v745-sub">${esc(record.clubName||'')}${record.date?' · '+esc(record.date):''}</div></div><div class="v745-chips">${v745Chips(rows)}</div></div>${v745Groups(rows,false)}`;
  }
  window.v745TimerReport=function(){
    const record=communityAgendaCurrentRecord();if(!record)return;
    let o=$('v745-report');if(o)o.remove();
    o=document.createElement('div');o.id='v745-report';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Timer’s report');
    o.innerHTML='<button type="button" class="v745-x" onclick="v745CloseReport()">Close</button><div class="v745-body"></div>';
    document.body.appendChild(o);v745PaintReport(record);
    try{const rq=o.requestFullscreen||o.webkitRequestFullscreen;const p=rq?.call(o);p?.catch?.(()=>{});}catch(_){}
    v745Wake(true);
  };
  window.v745CloseReport=function(){
    const o=$('v745-report');if(o)o.remove();v745Wake(false);
    if((document.fullscreenElement||document.webkitFullscreenElement)){try{const ex=document.exitFullscreen||document.webkitExitFullscreen;const p=ex?.call(document);p?.catch?.(()=>{});}catch(_){}}
  };
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('v745-report'))window.v745CloseReport();});
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&$('v745-report')&&!window.__v745Opening)window.v745CloseReport();});

  function ballotCandidateTiming(record,candidate){
    const logs=agendaMeetingToolData(record,false)?.timerLog||[];const name=normalized(candidate.name||'');
    const log=logs.find(x=>x.category===candidate.category&&((candidate.id&&x.candidateId===candidate.id)||(name&&normalized(x.person||'')===name)))||null;
    if(!log)return {status:'pending',label:'Timing pending',qualified:null,seconds:null};
    const q=typeof log.qualified==='boolean'?{qualified:log.qualified,reason:log.qualificationReason||''}:smartTimerQualification(candidate.category,Number(log.seconds)||0,Number(log.green)||candidate.green||300,Number(log.red)||candidate.red||420);
    return {status:q.qualified?'qualified':'disqualified',label:q.qualified?'Qualified':(q.reason||'Disqualified'),qualified:q.qualified,seconds:Number(log.seconds)||0};
  }
  function uniqueManualCandidateNames(data,category){return (data.manualCandidates?.[category]||[]).filter(Boolean);}
  meetingBallotCategoryCandidates=function(record,category){
    const data=agendaMeetingToolData(record);let base=[];
    if(category==='prepared')base=(record.speakers||[]).filter(s=>agendaPrintValue(s.name)).map((s,i)=>({id:`p${i}`,category:'prepared',name:smartTimerDisplayName(s.name,record),detail:s.title||'',green:smartTimerThresholdsForSpeaker(s).green,red:smartTimerThresholdsForSpeaker(s).red}));
    else if(category==='evaluation')base=(record.speakers||[]).filter(s=>agendaPrintValue(s.evaluator)).map((s,i)=>({id:`e${i}`,category:'evaluation',name:smartTimerDisplayName(s.evaluator,record),detail:`evaluating ${smartTimerDisplayName(s.name,record)||''}`,green:120,red:180}));
    else base=(data.topics||[]).map((name,i)=>({id:`t${i}`,category:'topics',name,detail:'',green:60,red:120}));
    uniqueManualCandidateNames(data,category).forEach((name,i)=>{if(!base.some(x=>normalized(x.name)===normalized(name)))base.push({id:`m${category[0]}${i}`,category,name,detail:'Manual fallback',green:category==='evaluation'?120:category==='topics'?60:300,red:category==='evaluation'?180:category==='topics'?120:420,manual:true});});
    return base.map(c=>({...c,timing:ballotCandidateTiming(record,c)}));
  };
  window.meetingBallotAddManualCandidate=function(){
    const record=communityAgendaCurrentRecord();if(!record)return;const data=agendaMeetingToolData(record);const category=$('meetingBallotFallbackCategory')?.value||'prepared';const input=$('meetingBallotFallbackName');const name=String(input?.value||'').trim();if(!name)return;
    if(category==='topics'){if(!data.topics.some(x=>normalized(x)===normalized(name)))data.topics.push(name);}else if(!data.manualCandidates[category].some(x=>normalized(x)===normalized(name)))data.manualCandidates[category].push(name);
    if(input)input.value='';saveData();renderMeetingBallot(record);renderSmartTimerPicker(record);
  };
  meetingBallotBuilderHTML=function(record){
    const cats=[['prepared','Prepared Speaker'],['evaluation','Evaluation'],['topics','Table Topics']];
    return cats.map(([key,label])=>{const rows=meetingBallotCategoryCandidates(record,key);const qualified=rows.filter(x=>x.timing.qualified===true).length,disqualified=rows.filter(x=>x.timing.qualified===false).length,pending=rows.filter(x=>x.timing.qualified===null).length;return `<div class="ballot-builder-card"><span>${esc(label)}</span><strong>${rows.length} candidate${rows.length===1?'':'s'}</strong><small>${qualified} qualified · ${disqualified} disqualified · ${pending} timing pending</small>${rows.map(x=>`<div class="candidate-line"><span>${esc(x.name)}</span><em class="timing-status ${x.timing.status}">${x.timing.seconds!==null?`${timerFormat(x.timing.seconds)} · `:''}${esc(x.timing.label)}</em></div>`).join('')||'<div class="small">No candidates yet</div>'}</div>`;}).join('');
  };
  meetingBallotChoiceHTML=function(record,category,title){
    const candidates=meetingBallotCategoryCandidates(record,category);const name=`ballot-${category}`;const emptyMessage=category==='topics'?'Add Table Topics contestants above.':'No candidates in this meeting record.';
    const choices=candidates.length?candidates.map(c=>{const dis=c.timing.qualified===false;const suffix=c.timing.qualified===true?'Qualified':c.timing.qualified===false?c.timing.label:'Timing pending';return `<label class="ballot-choice ${dis?'is-disqualified':''}"><input type="radio" name="${name}" value="${esc(c.id)}" ${dis?'disabled':''}><span>${esc(c.name)}${c.detail?`<small>${esc(c.detail)}</small>`:''}<em class="qualification-note">${esc(suffix)}${c.timing.seconds!==null?` · ${timerFormat(c.timing.seconds)}`:''}</em></span></label>`;}).join(''):`<div class="small">${esc(emptyMessage)}</div>`;
    return `<div class="ballot-category"><strong>${esc(title)}</strong>${choices}<label class="ballot-choice"><input type="radio" name="${name}" value=""><span>No favorite</span></label></div>`;
  };
  meetingBallotTallyFor=function(record,category){
    const data=agendaMeetingToolData(record),candidates=meetingBallotCategoryCandidates(record,category),counts=Object.fromEntries(candidates.map(c=>[c.id,0]));
    data.ballots.forEach(b=>{const id=b[category];const candidate=candidates.find(c=>c.id===id);if(id&&candidate&&candidate.timing.qualified!==false&&id in counts)counts[id]++;});
    return candidates.map(c=>({...c,count:counts[c.id]||0})).sort((a,b)=>{if(a.timing.qualified===false&&b.timing.qualified!==false)return 1;if(b.timing.qualified===false&&a.timing.qualified!==false)return -1;return b.count-a.count||a.name.localeCompare(b.name);});
  };
  meetingBallotTallyCard=function(record,category,title){
    const rows=meetingBallotTallyFor(record,category),eligible=rows.filter(x=>x.timing.qualified!==false),max=eligible.length?eligible[0].count:0,winners=max>0?eligible.filter(x=>x.count===max):[];
    return `<div class="ballot-tally-card"><span>${esc(title)}</span><strong>${agendaMeetingToolData(record)?.ballots?.length||0} ballots entered</strong>${rows.length?rows.map(r=>`<div class="ballot-tally-row ${r.timing.qualified===false?'is-disqualified':''}"><span>${esc(r.name)}<small>${r.timing.seconds!==null?`${timerFormat(r.timing.seconds)} · `:''}${esc(r.timing.label)}</small></span><b>${r.timing.qualified===false?'—':r.count}</b></div>`).join(''):'<div class="small">No candidates yet.</div>'}${winners.length?`<div class="ballot-winner">${winners.length>1?'Tie':'Leader'} · ${esc(winners.map(x=>x.name).join(' / '))}</div>`:''}</div>`;
  };
  const baseMeetingBallotOpenPublicPreview=meetingBallotOpenPublicPreview;
  meetingBallotOpenPublicPreview=function(){
    const record=communityAgendaCurrentRecord();if(!record)return;const data=agendaMeetingToolData(record);if(!data.ballotPublished)meetingBallotPublish();
    const categories=[['prepared','Favorite Prepared Speaker'],['evaluation','Favorite Evaluation'],['topics','Favorite Table Topics']];
    const body=categories.map(([key,title])=>{const rows=meetingBallotCategoryCandidates(record,key).filter(r=>r.timing.qualified!==false);return `<div style="margin:22px 0"><strong style="font-size:22px">${esc(title)}</strong>${rows.map(r=>`<div style="margin-top:10px;padding:11px 14px;border:1px solid rgba(255,255,255,.18);border-radius:12px">${esc(r.name)}${r.detail?` · ${esc(r.detail)}`:''}</div>`).join('')}<div style="margin-top:10px;padding:11px 14px;border:1px solid rgba(255,255,255,.18);border-radius:12px">No favorite</div></div>`;}).join('');
    const overlay=$('agendaSecretSlideOverlay'),content=$('agendaSecretSlideContent');if(!overlay||!content)return;content.innerHTML=`<strong>${esc(record.clubName)} Ballot</strong><p>VOTE YOUR FAVORITE</p>${body}`;overlay.classList.add('active');overlay.setAttribute('aria-hidden','false');
  };

  const baseRenderAgendaMeetingTools=renderAgendaMeetingTools;
  renderAgendaMeetingTools=function(record){
    renderMeetingToolsMeetingSelector();
    if(!record){renderSmartTimerPicker(null);const builder=$('meetingBallotBuilder');if(builder)builder.innerHTML='';return;}
    if(meetingTimerState.recordId!==record.id)meetingTimerResetState(record);
    if(!meetingTimerState.selectionId){const first=smartTimerItems(record,'prepared')[0]||smartTimerItems(record,'evaluation')[0]||null;if(first){smartTimerCategory=first.category;smartTimerApplyItem(first,record);}}
    const timerRole=$('meetingTimerRole');if(timerRole)timerRole.textContent=record.roles?.timer&&!agendaIsPlaceholder(record.roles.timer)?`Meeting Timer · ${smartTimerDisplayName(record.roles.timer,record)}`:'Agenda-linked smart timing';
    renderSmartTimerPicker(record);renderMeetingTimerLog(record);renderMeetingBallot(record);updateMeetingTimerDisplay();
  };

  // Existing custom threshold fields remain editable. They modify the selected person's timing, not a global preset.
  meetingTimerCustomChanged=function(){
    meetingTimerState.green=timerParseClock($('meetingTimerGreen')?.value);meetingTimerState.yellow=timerParseClock($('meetingTimerYellow')?.value);meetingTimerState.red=timerParseClock($('meetingTimerRed')?.value);meetingTimerState.preset='custom';updateMeetingTimerDisplay();renderSmartTimerSelectionSummary(communityAgendaCurrentRecord());
  };

  document.addEventListener('DOMContentLoaded',()=>{const record=communityAgendaCurrentRecord();if(record)renderAgendaMeetingTools(record);});
})();

/* ===== script v544-timer-clear-slide-jump ===== */
(function(){
 function refresh(record){saveData();renderMeetingTimerLog(record);renderSmartTimerPicker(record);renderMeetingBallot(record);renderMeetingToolsMeetingSummary(record);syncAgendaPresentationResults(record);}
 window.clearTimerTimesV544=function(all){
  const record=communityAgendaCurrentRecord();if(!record)return;
  const data=agendaMeetingToolData(record),state=meetingTimerState;
  if(!all&&(state.recordId!==record.id||!state.person)){alert('Select a person for this meeting first.');return;}
  const category=state.category||'other';
  const matches=row=>row.category===category&&(state.candidateId&&row.candidateId?row.candidateId===state.candidateId:normalized(row.person)===normalized(state.person));
  const rows=data.timerLog||[],count=all?rows.length:rows.filter(matches).length;
  if(!count){alert('No saved times to clear. Use Reset to clear the stopwatch.');return;}
  if(!confirm(all?'Clear all saved times for this meeting?':'Clear all saved times for '+state.person+' in this category?'))return;
  meetingTimerReset();data.timerLog=all?[]:rows.filter(row=>!matches(row));
  const input=document.getElementById('meetingTimerManualTime');if(input)input.value='';
  refresh(record);
 };
 const log=window.renderMeetingTimerLog;
 window.renderMeetingTimerLog=function(record){const result=log.apply(this,arguments);const anchor=document.getElementById('meetingTimerFinish');
  if(anchor&&!document.getElementById('v544ClearTimes')){
   const bar=document.createElement('div');bar.id='v544ClearTimes';bar.style.cssText='display:flex;gap:10px;flex-wrap:wrap;margin:12px 0';
   for(const [label,all] of [['Clear selected saved time',false],['Reset all saved times',true]]){const b=document.createElement('button');b.type='button';b.className='btn ghost';b.textContent=label;b.onclick=()=>clearTimerTimesV544(all);bar.appendChild(b);}
   anchor.parentNode.insertAdjacentElement('afterend',bar);
  }return result;
 };
 function cardFor(target){return target.closest?.('#agendaSlideOutline .agenda-slide-card');}
 function jump(card){
  const record=communityAgendaCurrentRecord();if(!record)return;
  const cards=[...document.querySelectorAll('#agendaSlideOutline > .agenda-slide-card')],index=cards.indexOf(card);
  const full=agendaPresentationSlides(record,agendaPresentationTemplate(record)),slide=full[index];if(!slide)return;
  if(slide.hiddenV481){alert('This slide is hidden. Choose Show before presenting it.');return;}
  const visible=full.filter(s=>!s.hiddenV481),target=full.slice(0,index).filter(s=>!s.hiddenV481).length;
  if(target>=visible.length)return;
  const secret=document.getElementById('agendaSecretSlideOverlay');secret?.classList.remove('active');secret?.setAttribute('aria-hidden','true');
  openClubPresentationMode(target);
 }
 document.addEventListener('dblclick',event=>{const card=cardFor(event.target);if(!card||event.target.closest('button,input,select,a'))return;event.preventDefault();jump(card);});
 let lastTouch=null;
 document.addEventListener('pointerup',event=>{
  if(event.pointerType!=='touch')return;const card=cardFor(event.target);if(!card||event.target.closest('button,input,select,a'))return;
  const now=Date.now();if(lastTouch&&lastTouch.card===card&&now-lastTouch.time<400&&Math.hypot(event.clientX-lastTouch.x,event.clientY-lastTouch.y)<24){lastTouch=null;event.preventDefault();jump(card);}else lastTouch={card,time:now,x:event.clientX,y:event.clientY};
 });
 const preview=window.renderAgendaPresentationPrototype;
 window.renderAgendaPresentationPrototype=function(){const result=preview.apply(this,arguments);document.querySelectorAll('#agendaSlideOutline > .agenda-slide-card').forEach(card=>{card.title='Double-click or double-tap to present this slide';card.style.touchAction='manipulation';});return result;};
})();

/* ===== function timerRunning ===== */
function timerRunning(){try{return !!(typeof meetingTimerState!=='undefined'&&meetingTimerState&&meetingTimerState.running);}catch(_){return false;}}

/* ===== script v691-bsc-ge-timer ===== */
/* v691 (owner request 9 December 2026), Bali Speakers Club deck: the Timer is not one of the General
   Evaluation speakers. The GE session ends with the usual Timer's Report slide (after the General
   Evaluator), like every other session; the GE speaker slides count only the speakers that remain. */
(function(){
'use strict';
const prev=window.agendaPresentationSlides;
if(typeof prev!=='function'||prev.__v691)return;
const STORE='hdg_hidden_slides_v481';
const load=()=>{try{return JSON.parse(localStorage.getItem(STORE)||'{}')||{};}catch(_){return {};}};
function bsc(deck,record){
 const i=deck.findIndex(s=>s.v481key==='ge-role-timer');
 if(i<0)return deck;
 const timer=deck[i].title||'';
 const out=deck.filter((s,j)=>j!==i);
 const roles=out.filter(s=>/^ge-role-/.test(s.v481key||''));
 const n=roles.length;
 const renum=out.map(s=>{if(!/^ge-role-/.test(s.v481key||''))return s;const k=roles.indexOf(s)+1;return Object.assign({},s,{eyebrow:`General Evaluation · ${k} of ${n}`});});
 const hid=load()[record.id]||{},key='timer-ge';
 const slide={layout:'timing-report',type:'timer',title:'Timer’s Report',subtitle:timer,tone:'bsc',flowStage:'ge',v481key:key,defaultHidden:false,
  hiddenV481:Object.prototype.hasOwnProperty.call(hid,key)?!!hid[key]:false};
 const at=renum.findIndex(s=>s.v481key==='ge-role-ge');
 renum.splice(at<0?renum.length:at+1,0,slide);
 return renum;
}
const next=function(record,key){
 const deck=prev.apply(this,arguments);
 if(key!=='bsc'||!record||!Array.isArray(deck))return deck;
 try{return bsc(deck,record);}catch(e){console.error('v691 GE timer',e);return deck;}
};
next.__v691=true;window.agendaPresentationSlides=next;
})();

/* ===== function refreshTimerShortcut ===== */
function refreshTimerShortcut(){
  const timer=bar.querySelector('[data-v725-action="return"]');
  const {stopwatch,manual}=pendingTime();
  timer.hidden=!(stopwatch||manual)||view?.[2]==='timer';
}

/* ===== function confirmTimer ===== */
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