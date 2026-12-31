/* v773: Tools → Meetings gets one top bar (Overview · Agenda · Table Topics · Slides · Timer & Ballot) and each
   tool is laid out as in the approved mockup. Screens only: the app's own controls are moved into the new layout
   and call the app's own functions. Ballot counts typed here go into the same data.ballots list as before. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const H=v=>esc(v==null?'':v);
const TABS=[['overview767','Overview'],['agenda','Agenda'],['ttm','Table Topics'],['slides','Slides'],['meetingTools','Timer & Ballot']];
const TOOL=new Set(TABS.slice(1).map(t=>t[0]));
const PANEL={agenda:'communityPanelAgenda',ttm:'communityPanelTtm',slides:'communityPanelSlides',meetingTools:'communityPanelMeetingTools'};

const ICON={
 png:'<rect x="4" y="5" width="16" height="14" rx="2"/><path d="m7 16 4-5 3 3 2-2 3 4M9 9h.01"/>',
 pdf:'<path d="M14 3H6v18h12V7zM14 3v4h4M12 10v7m0 0-3-3m3 3 3-3"/>',
 print:'<path d="M7 9V4h10v5M7 17H5v-6h14v6h-2M7 14h10v6H7z"/>',
 msg:'<path d="M4 20l1.4-4.2A8 8 0 1 1 8.4 18.7z"/>',
 import:'<path d="M12 15V4m0 0L8 8m4-4 4 4M5 19h14"/>',
 numbers:'<path d="M9 4 7 20M17 4l-2 16M4 9h16M4 15h16"/>',
 trash:'<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
 replace:'<path d="M12 15V5m0 0L8 9m4-4 4 4M5 19h14"/>',
 left:'<path d="m15 6-6 6 6 6"/>',right:'<path d="m9 6 6 6-6 6"/>',
 play:'<path d="m8 5 11 7-11 7z"/>',
 pptx:'<path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"/>',
 full:'<path d="M5 10V5h5M19 10V5h-5M5 14v5h5M19 14v5h-5"/>',
 keys:'<rect x="3" y="7" width="18" height="11" rx="2"/><path d="M7 11h.01M11 11h.01M15 11h.01M8 15h8"/>',
 eye:'<path d="M2.5 12S6 6 12 6s9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6z"/><circle cx="12" cy="12" r="2.600"/>',
 addperson:'<circle cx="10" cy="8" r="3.200"/><path d="M4 19c0-3.300 2.700-5 6-5 1 0 2 .200 2.800.600M18 13v6M15 16h6"/>',
 lock:'<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M9 11V8a3 3 0 0 1 6 0v3"/>',
 minus:'<path d="M6 12h12"/>',plus:'<path d="M12 5v14M5 12h14"/>'
};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
const ico=(k,label,act,v='',cls='ds-quiet')=>`<button type="button" class="ds-btn ds-m ${cls} ds-ico" aria-label="${H(label)}" title="${H(label)}" data-mx="${act}" data-v="${H(v)}">${svg(k)}</button>`;
const el=(html)=>{const t=document.createElement('template');t.innerHTML=html.trim();return t.content.firstElementChild;};

const record=()=>communityAgendaCurrentRecord();
const active=()=>!$('community').hidden&&document.body.classList.contains('mt767');
const made=r=>!!r&&generatedMeetingsV725.has(r.id);
const person=(v,r)=>agendaMeetingPersonName(v,r)||agendaPrintValue(v)||'';
function toast(text){window.hdgToast?window.hdgToast(text):alert(text);}

/* ---------- the top bar ---------- */
const meetings=()=>agendaStore().filter(r=>r.meetingDate&&meetingClubAllowedV725(r.clubNumber))
 .sort((a,b)=>a.meetingDate.localeCompare(b.meetingDate));
const clubShort=r=>taskClubShortName({clubNumber:r.clubNumber})||r.clubName||'Meeting';
const dayLabel=iso=>new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'});
let top=null,crumbs=null;
function build(){
 const bar=$('hdgTop');if(!bar)return false;
 if(top)return true;
 top=el(`<div id="mxTop" class="no-print"><div class="ds-seg mx-tabs" role="group" aria-label="Meeting tools">${TABS.map(([v,l])=>`<button type="button" data-mx="tab" data-v="${v}" aria-pressed="false">${H(l)}</button>`).join('')}</div>
  <select class="mx-pick" aria-label="Choose the meeting"></select></div>`);
 bar.insertBefore(top,bar.querySelector('.hs-controls'));
 crumbs=el('<span class="mx-crumb"><span>Tools</span><i aria-hidden="true">/</i></span>');
 bar.querySelector('.hs-crumb').insertBefore(crumbs,$('pageTitle'));
 top.addEventListener('click',onClick);
 top.querySelector('select').addEventListener('change',e=>{
  const id=e.target.value;if(!id||selectCommunityAgendaMeeting(id)===false)return sync();
  window.hdg767Select?.(id);
  showCommunityPanel(activeCommunityPanel);
 });
 return true;
}
function drawTop(){
 const panel=activeCommunityPanel;
 top.querySelectorAll('[data-mx="tab"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===panel)));
 const all=meetings(),id=(panel==='overview767'?window.hdg767Current?.():record()?.id)||'',pick=top.querySelector('select');
 const options=all.map(r=>`<option value="${H(r.id)}">● ${H(clubShort(r))} · ${H(dayLabel(r.meetingDate))}</option>`).join('');
 pick.innerHTML=all.length?(all.some(r=>r.id===id)?'':'<option value="">Choose a meeting</option>')+options:'<option value="">No saved meetings</option>';
 pick.value=all.some(r=>r.id===id)?id:'';
}
function goTab(panel){
 if(panel!=='overview767'){
  const id=activeCommunityPanel==='overview767'?window.hdg767Current?.():'';
  if(id&&record()?.id!==id&&selectCommunityAgendaMeeting(id)===false)return;
 }
 showCommunityPanel(panel);
 window.scrollTo({top:0,behavior:'instant'});
}

/* ---------- Agenda ---------- */
const FLOWS=[['speeches-evaluations-break-topics-ge','Speeches first','Speeches → Evaluations → Break → Table Topics → GE'],
 ['speeches-topics-break-evaluations-ge','Topics first','Speeches → Table Topics → Break → Evaluations → GE'],
 ['speeches-break-topics-evaluations-ge','Break first','Speeches → Break → Table Topics → Evaluations → GE']];
let ag=null;
function installAgenda(){
 const panel=$('communityPanelAgenda');
 ag=el(`<div class="mx-ag">
  <aside class="mx-card mx-design"><h3>Design</h3>
   <button type="button" class="ds-btn ds-m ds-quiet mx-auto" data-mx="auto">Auto · club</button>
   <div class="mx-thumbs"></div>
   <p class="mx-note">11 A4 layouts · the club’s own is picked first</p>
   <label class="mx-field"><span>Structure</span><select class="app-standard-select" data-mx-change="format"><option value="regular">Regular</option><option value="edu">Education session</option><option value="installation">Installation</option><option value="marathon">Speech marathon</option></select></label>
   <div class="mx-field"><span>Meeting order</span><div class="ds-seg mx-flow" role="group" aria-label="Meeting order">${FLOWS.map(([v,l,t])=>`<button type="button" data-mx="flow" data-v="${v}" title="${H(t)}" aria-label="${H(t)}" aria-pressed="false">${l}</button>`).join('')}</div></div>
   <label class="mx-switch"><span>TM / DTM before names</span><input type="checkbox" role="switch" data-mx-change="tm"></label>
  </aside>
  <section class="mx-card mx-preview" aria-label="Agenda preview"><div class="mx-page"></div><p class="mx-empty">No meeting selected.</p><div class="mx-under"></div></section>
  <aside class="mx-card mx-export"><h3>Export</h3>
   <div class="mx-acts">${ico('png','Download the agenda as a PNG picture','png','','ds-pri')}${ico('pdf','Download the agenda as PDF','pdf')}${ico('print','Print the agenda','print')}${ico('msg','Copy the roster for WhatsApp','wa')}</div>
   <div class="mx-checks"></div>
  </aside></div>`);
 panel.insertBefore(ag,panel.firstChild);
 const move=(id,to)=>{const n=$(id);if(n)ag.querySelector(to).appendChild(n);};
 move('agendaGeneratedView','.mx-page');
 move('agendaGenerateStatus','.mx-under');
 move('agendaGenerateButton','.mx-under');
 const editor=$('agendaRecordEditorDisclosure');
 if(editor){
  ag.after(editor);
  const save=panel.querySelector('button[onclick^="saveAgendaRecordEditor"]');
  if(save){const foot=el('<div class="mx-save"></div>');foot.appendChild(save);editor.appendChild(foot);}
 }
 ag.addEventListener('click',onClick);
 ag.addEventListener('change',e=>{
  /* the meeting format buttons in the editor below do the work */
  if(e.target.dataset.mxChange==='format'){document.querySelector(`#v491Format .v491-seg [data-f="${e.target.value}"]`)?.click();drawAgenda();return;}
  if(e.target.dataset.mxChange!=='tm')return;
  const box=$('agendaUseTmPrefix');if(!box)return;
  box.checked=e.target.checked;saveAgendaRecordEditor();drawAgenda();
 });
}
const FIELD=[[/^TOM\b/,'agendaEditTom'],[/^GE\b/,'agendaEditGe'],[/^TTM\b/,'agendaEditTtm'],[/^Timer\b/,'agendaEditTimer'],[/^SAA\b/,'agendaEditSaa']];
function fieldFor(warning){
 const hit=FIELD.find(([re])=>re.test(warning));if(hit)return hit[1];
 return /speaker|evaluator/i.test(warning)?'agendaSpeakersDisclosure':'agendaRecordEditorDisclosure';
}
function fix(warning){
 const d=$('agendaRecordEditorDisclosure');if(!d)return;d.open=true;
 const id=fieldFor(warning);let target=$(id)||d;
 const n=/^Speaker (\d+) (name|title|evaluator)/.exec(warning);
 if(n){
  const row=$('agendaSpeakerEditor')?.children[Number(n[1])-1];
  const inputs=row?[...row.querySelectorAll('input,select')]:[];
  target=inputs.find(i=>new RegExp(n[2],'i').test(`${i.placeholder} ${i.className} ${i.name} ${i.getAttribute('data-field')||''} ${i.closest('label,.field')?.textContent||''}`))||row||target;
 }
 for(let p=target.closest('details');p;p=p.parentElement?.closest('details'))p.open=true;
 if(target.tagName==='DETAILS')target.open=true;
 target.scrollIntoView({block:'center'});target.focus?.({preventScroll:true});
}
let warnings=[];
function drawAgenda(){
 const r=record(),lib=$('agendaTemplateLibraryV371');
 if(lib&&!ag.contains(lib))ag.querySelector('.mx-thumbs').appendChild(lib);
 if(lib)lib.open=true;
 ag.classList.toggle('is-empty',!r);
 ag.querySelector('.mx-auto').setAttribute('aria-pressed',String(($('agendaVisualStyle')?.value||'auto')==='auto'));
 const flow=r?agendaMeetingFlow(r):'';
 ag.querySelectorAll('[data-mx="flow"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===flow)));
 const format=ag.querySelector('[data-mx-change="format"]'),key=r?.template||'';
 format.value=/^edu/.test(key)?'edu':key==='installation'||key==='marathon'?key:'regular';format.disabled=!r;
 const tm=ag.querySelector('[data-mx-change="tm"]');tm.checked=!!r?.useTmPrefix;tm.disabled=!r;
 ag.querySelectorAll('.mx-acts button').forEach(b=>b.disabled=!r);
 warnings=r?agendaValidateMeeting(r):[];
 ag.querySelector('.mx-checks').innerHTML=!r?'':warnings.length
  ?`<h4>Before you print · ${warnings.length}</h4><ul>${warnings.map((w,i)=>`<li><span>${H(w)}</span><button type="button" class="ds-btn ds-m ds-quiet" data-mx="fix" data-v="${i}">${/not assigned|missing/.test(w)&&!/title/.test(w)?'Assign':'Fix'}</button></li>`).join('')}</ul>`
  :'<h4 class="is-ok">Ready to print</h4>';
 fitPage();
}
/* the preview is the app's own A4 page, shrunk to the middle column; export and print read the page itself */
function fitPage(){
 if(!ag)return;
 const view=$('agendaGeneratedView'),page=view?.querySelector('.agenda-a4-page'),box=ag.querySelector('.mx-page');
 if(!view||!box.clientWidth)return;
 view.style.zoom='';
 const wide=page?page.offsetWidth:0;
 if(wide)view.style.zoom=String(Math.min(1,box.clientWidth/wide).toFixed(4));
}
function showAgendaTab(){
 const r=record();
 /* the preview is the generated page: make it on arrival, without saving or moving anything */
 if(r&&!made(r)){generatedMeetingsV725.add(r.id);renderCommunityAgendaRecord();}
 drawAgenda();
 setTimeout(drawAgenda,250);
}
async function png(){
 const r=record();if(!r)return;
 if(!made(r)){generatedMeetingsV725.add(r.id);renderCommunityAgendaRecord();}
 const page=$('agendaGeneratedView')?.querySelector('.agenda-a4-page');
 if(!page||!window.hdgAgendaCaptureV773)return toast('The agenda picture could not be made.');
 try{
  if(document.fonts){await Promise.all(['400','600','700','800'].map(w=>document.fonts.load(`${w} 16px AgendaMontserratV415`)));await document.fonts.ready;}
  const shot=await window.hdgAgendaCaptureV773(page),img=new Image();
  img.src=shot.data;await img.decode();
  const canvas=document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
  canvas.getContext('2d').drawImage(img,0,0);
  const blob=await new Promise(res=>canvas.toBlob(res,'image/png'));
  const a=document.createElement('a'),href=URL.createObjectURL(blob);
  a.href=href;a.download=`Agenda_${clubShort(r).replace(/[^a-z0-9]+/gi,'_')}_${r.meetingDate}.png`;
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),15000);
 }catch(e){console.warn('v773 PNG',e);toast('The agenda picture could not be made. The PDF still works.');}
}

/* ---------- Table Topics ---------- */
let tt=null,picked=0;
const board=r=>agendaMeetingToolData(r,true).tableTopicsBoard;
const filled=it=>!!(it&&(it.image||String(it.prompt||'').trim()));
function installTopics(){
 const panel=$('communityPanelTtm'),tool=$('agendaTableTopicsTool'),grid=$('agendaTableTopicsGrid');
 if(!tool||!grid)return;
 tt=el(`<div class="mx-tt">
  <section class="mx-card mx-board">
   <div class="mx-cardhead"><div><h3 class="mx-title">Picture board</h3><p class="mx-note">Each picture becomes its own slide. Click a picture during the meeting to jump to it.</p></div>
    <div class="mx-acts"><div class="ds-seg" role="group" aria-label="Number of pictures">${[8,9,10].map(n=>`<button type="button" data-mx="count" data-v="${n}" aria-pressed="false">${n}</button>`).join('')}</div>
    ${ico('import','Import ready-made Table Topics slides','tt-import')}${ico('numbers','Use numbers instead of pictures','numbers')}${ico('trash','Clear the board','tt-clear')}</div></div>
   <div class="mx-grid"></div>
  </section>
  <aside class="mx-side"><section class="mx-card mx-sel"></section><section class="mx-card mx-spoken"></section></aside></div>`);
 panel.insertBefore(tt,panel.firstChild);
 tt.querySelector('.mx-grid').appendChild(grid);
 tt.addEventListener('click',onClick);
 /* a filled tile is chosen by a click; an empty one still opens the file picker at once */
 grid.addEventListener('click',e=>{
  const tile=e.target.closest('.agenda-topic-tile');if(!tile)return;
  const i=[...grid.children].indexOf(tile);picked=i;
  const r=record();
  if(r&&e.target.closest('.agenda-topic-image')&&!e.target.closest('.agenda-topic-change')&&filled(board(r).items[i]))e.preventDefault();
  drawTopicSide();
 });
 grid.addEventListener('focusin',e=>{const i=[...grid.children].indexOf(e.target.closest('.agenda-topic-tile'));if(i>=0&&i!==picked){picked=i;drawTopicSide();}});
 grid.addEventListener('input',()=>{drawTopicTitle();const p=tt.querySelector('.mx-prompt'),r=record();if(p&&r)p.value=board(r).items[picked]?.prompt||'';});
 new MutationObserver(()=>{if(active()&&activeCommunityPanel==='ttm')drawTopics();}).observe(grid,{childList:true});
}
function saveBoard(r){saveData();renderAgendaTableTopicsTool(r);renderAgendaPresentationPrototype(r,made(r));}
function drawTopicTitle(){
 const r=record(),b=r&&board(r);
 tt.querySelector('.mx-title').textContent=b?`Picture board · ${b.items.slice(0,b.count).filter(filled).length} of ${b.count} filled`:'Picture board';
}
function drawTopicSide(){
 const r=record(),sel=tt.querySelector('.mx-sel');
 [...$('agendaTableTopicsGrid').children].forEach((t,i)=>t.classList.toggle('is-picked',i===picked));
 if(!r){sel.innerHTML='<p class="mx-note">Choose a meeting first.</p>';return;}
 const b=board(r),it=b.items[picked]||{},numbers=b.mode==='numbers';
 const deck=clubPresentationDeck().deck,at=deck.findIndex(s=>s.layout==='topic-prompt'&&s.topicIndex===picked);
 sel.innerHTML=`<h3>${numbers?'Number':'Picture'} ${picked+1}</h3>
  <div class="mx-shot">${numbers?`<b>${picked+1}</b>`:it.image?`<img src="${H(it.image)}" alt="Picture ${picked+1}">`:'<span>No picture yet</span>'}</div>
  <label class="mx-field"><span>Prompt</span><textarea class="mx-prompt" rows="3" placeholder="Optional prompt or question">${H(it.prompt||'')}</textarea></label>
  <div class="mx-acts">${numbers?'':ico('replace',it.image?'Replace this picture':'Add a picture','tt-replace')}${ico('left','Move earlier','tt-move','-1')}${ico('right','Move later','tt-move','1')}${ico('trash','Remove this picture and prompt','tt-delete')}
  <span class="mx-slide">${at>=0?`Slide ${at+1}`:'Not on a slide yet'}</span></div>`;
 sel.querySelector('textarea').addEventListener('input',e=>{
  agendaTopicPromptChanged(picked,e.target.value);
  const input=$('agendaTableTopicsGrid').children[picked]?.querySelector('.agenda-topic-copy input');if(input)input.value=e.target.value;
  drawTopicTitle();
 });
}
function drawSpoken(){
 const r=record(),log=r?(agendaMeetingToolData(r,false)?.timerLog||[]).filter(x=>x.category==='topics').slice().reverse():[];
 tt.querySelector('.mx-spoken').innerHTML=`<h3>Spoken so far</h3>${log.length?`<ul>${log.map(x=>`<li><span>${H(x.person)}</span><b>${H(timerFormat(x.seconds))}</b></li>`).join('')}</ul>`:'<p class="mx-note">Nobody has been timed yet.</p>'}
  <p class="mx-note">Names come from the Timer, so the ballot knows who spoke.</p>`;
}
function drawTopics(){
 const r=record(),b=r&&board(r);
 picked=Math.min(picked,(b?.count||8)-1);
 tt.querySelectorAll('[data-mx="count"]').forEach(x=>{x.setAttribute('aria-pressed',String(Number(x.dataset.v)===(b?.count||8)));x.disabled=!r;});
 tt.querySelector('[data-mx="numbers"]').setAttribute('aria-pressed',String(b?.mode==='numbers'));
 drawTopicTitle();drawTopicSide();drawSpoken();
}

/* ---------- Slides ---------- */
let sl=null,chosen=0;
const GROUPS=[['agenda','Agenda & roles',s=>['overview','roles','ge-report'].includes(s.layout)],
 ['speakers','Speakers & evaluators',s=>['speaker','evaluation'].includes(s.layout)],
 ['topics','Table Topics',s=>/topic/.test(s.layout||'')],
 ['timer','Timer cards',s=>s.layout==='timing-report'||s.type==='timer']];
function installSlides(){
 const panel=$('communityPanelSlides'),outline=$('agendaSlideOutline');if(!outline)return;
 sl=el(`<div class="mx-sl">
  <aside class="mx-card mx-strip" aria-label="Slides"></aside>
  <section class="mx-stage"><div class="mx-screen"></div>
   <div class="mx-acts">${ico('left','Previous slide','sl-step','-1')}<b class="mx-of">0 / 0</b>${ico('right','Next slide','sl-step','1')}</div>
   <p class="mx-note">Text comes from the meeting; change it in Overview</p><div class="mx-extras"></div></section>
  <aside class="mx-card mx-deck">
   <button type="button" class="ds-btn ds-m ds-pri" data-mx="present">${svg('play')}<span>Present</span></button>
   <div class="mx-acts">${ico('pptx','Export as PowerPoint','pptx')}<span class="mx-beta">Beta</span></div>
   <label class="mx-field"><span>Template</span><span class="mx-template"></span></label>
   <fieldset class="mx-indeck"><legend>In this deck</legend>${GROUPS.map(([k,l])=>`<label class="mx-switch"><span>${l}</span><input type="checkbox" role="switch" data-mx-change="${k}"></label>`).join('')}</fieldset>
   <div class="mx-more"></div>
  </aside></div>`);
 panel.insertBefore(sl,panel.firstChild);
 sl.querySelector('.mx-strip').appendChild(outline);
 const template=$('agendaPresentationTemplate');if(template)sl.querySelector('.mx-template').appendChild(template);
 const details=$('v562ModuleDetails');if(details)sl.querySelector('.mx-more').appendChild(details);
 sl.addEventListener('click',onClick);
 sl.addEventListener('change',e=>{
  const group=GROUPS.find(g=>g[0]===e.target.dataset.mxChange),r=record();if(!group||!r)return;
  const hide=!e.target.checked;
  r.slideVisibilityV570=r.slideVisibilityV570||{};
  agendaPresentationSlides(r,agendaPresentationTemplate(r)).filter(group[2]).forEach(s=>r.slideVisibilityV570[s.v481key]=hide);
  if(group[0]==='topics')r.hideTableTopicsV570=hide;
  saveData();renderAgendaPresentationPrototype(r,true);drawSlides();
 });
 /* a click chooses the slide shown large; the card's own Hide button and double-click still work */
 outline.addEventListener('click',e=>{
  const card=e.target.closest('.agenda-slide-card');if(!card||e.target.closest('button'))return;
  e.stopPropagation();chosen=[...outline.querySelectorAll(':scope > .agenda-slide-card')].indexOf(card);drawStage();
 },true);
 new MutationObserver(()=>{if(active()&&activeCommunityPanel==='slides')requestAnimationFrame(drawSlides);}).observe(outline,{childList:true});
}
const cards=()=>[...$('agendaSlideOutline').querySelectorAll(':scope > .agenda-slide-card')];
function drawStage(){
 const all=cards(),screen=sl.querySelector('.mx-screen');
 chosen=Math.max(0,Math.min(chosen,all.length-1));
 all.forEach((c,i)=>c.setAttribute('aria-current',String(i===chosen)));
 screen.textContent='';
 const card=all[chosen];
 if(card){
  const copy=card.cloneNode(true);
  copy.querySelectorAll('button').forEach(b=>b.remove());copy.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
  copy.removeAttribute('onclick');copy.removeAttribute('title');
  screen.appendChild(copy);
 }else screen.innerHTML='<p class="mx-note">No slides yet. Choose a meeting first.</p>';
 sl.querySelector('.mx-of').textContent=`${all.length?chosen+1:0} / ${all.length}`;
}
function drawSlides(){
 /* the app adds these beside the storyboard when it first draws it */
 const note=$('v481HiddenNote'),extras=$('v482Extras'),details=$('v562ModuleDetails');
 if(note&&note.parentNode!==sl.querySelector('.mx-strip'))sl.querySelector('.mx-strip').prepend(note);
 if(extras&&extras.parentNode!==sl.querySelector('.mx-extras'))sl.querySelector('.mx-extras').appendChild(extras);
 if(details&&!sl.contains(details))sl.querySelector('.mx-more').appendChild(details);
 const r=record(),deck=r?agendaPresentationSlides(r,agendaPresentationTemplate(r)):[];
 GROUPS.forEach(([k,,test])=>{
  const list=deck.filter(test),box=sl.querySelector(`[data-mx-change="${k}"]`);
  box.disabled=!list.length;box.checked=list.some(s=>!s.hiddenV481);
  box.indeterminate=box.checked&&list.some(s=>s.hiddenV481);
 });
 drawStage();
}
function present(){
 if(!record())return toast('Choose a meeting first.');
 const r=record(),deck=agendaPresentationSlides(r,agendaPresentationTemplate(r));
 openClubPresentationMode(deck.slice(0,chosen).filter(s=>!s.hiddenV481).length);
}

/* ---------- Timer & Ballot ---------- */
let mt=null,showCounts=false;
const STEPS={setup:'1 Build',entry:'2 Enter votes',results:'3 Results'};
function installMeetingTools(){
 const panel=$('communityPanelMeetingTools');
 const timer=panel?.querySelector('.timer-tool-panel'),ballot=panel?.querySelector('.ballot-tool-panel');if(!timer||!ballot)return;
 mt=panel;panel.classList.add('mx-mt');
 timer.prepend(el(`<div class="mx-cardhead"><h3>Timer</h3>${ico('full','Full-screen colour card for the room','full')}</div>`));
 ballot.prepend(el(`<div class="mx-cardhead"><h3>Ballot</h3><div class="mx-acts">${ico('eye','Preview the voter ballot','preview')}${ico('addperson','Add a candidate','candidate')}</div></div>`));
 const screen=$('meetingTimerScreen');
 screen.appendChild(el('<div class="mx-bar" aria-hidden="true"><i></i></div>'));
 screen.addEventListener('click',()=>screen.classList.remove('mx-full'));
 const clock=$('meetingTimerClock');
 new MutationObserver(drawBar).observe(clock,{childList:true,characterData:true,subtree:true});
 const finish=$('meetingTimerFinish'),form=$('meetingTimerManualForm');
 if(finish&&form){finish.after(el(ico('keys','Type a time (715 → 7:15)','type')));finish.parentElement.after(form);}
 timer.querySelector('.timer-thresholds')&&screen.after(timer.querySelector('.timer-thresholds'));
 $('meetingTimerLog')?.before(el('<p class="mx-label">Recorded tonight</p>'));
 ballot.querySelectorAll('[data-ballot-admin-view]').forEach(b=>b.textContent=STEPS[b.dataset.ballotAdminView]);
 const entry=$('meetingBallotEntry');
 if(entry){
  const tally=el('<div id="mxTally"></div>'),paper=el('<details class="mx-paper"><summary>Enter one paper ballot at a time</summary></details>');
  entry.before(tally,paper);
  const submit=$('ballotAdminEntry').querySelector('button[onclick^="meetingBallotSubmit"]');
  paper.appendChild(entry);if(submit)paper.appendChild(submit.closest('.meeting-timer-actions,.ballot-actions,div:not(#ballotAdminEntry)')||submit);
  new MutationObserver(drawTally).observe(entry,{childList:true});
 }
 ballot.appendChild(el(`<p class="mx-lock">${svg('lock')}<span>Votes are anonymous. Winners stay hidden on the slides until you show them.</span></p>`));
 /* + name: the app's Table Topics name box */
 const picker=$('smartTimerPicker');
 new MutationObserver(addNameChip).observe(picker,{childList:true});
 addNameChip();
 panel.addEventListener('click',onClick);
}
function addNameChip(){
 const picker=$('smartTimerPicker');if(!picker||picker.querySelector('.mx-add'))return;
 picker.appendChild(el('<button type="button" class="mx-add" data-mx="addname"><strong>+ name</strong><small>Table Topics speaker</small></button>'));
}
function drawBar(){
 const bar=mt?.querySelector('.mx-bar i');if(!bar)return;
 const max=meetingTimerState.red+30;
 bar.style.width=`${max?Math.min(100,meetingTimerElapsed()/10/max):0}%`;
}
function tallyRows(r,category){
 const ballots=agendaMeetingToolData(r).ballots;
 return meetingBallotCategoryCandidates(r,category).map(c=>({c,n:ballots.filter(b=>b[category]===c.id).length}));
}
function drawTally(){
 const host=$('mxTally'),r=record();if(!host)return;
 if(!r){host.innerHTML='<p class="mx-note">Choose a meeting first.</p>';return;}
 host.innerHTML=`<button type="button" class="ds-btn ds-m ds-quiet" data-mx="counts" aria-pressed="${showCounts}">${showCounts?'Hide counts':'Show counts'}</button>`+
  [['prepared','Best Speaker'],['evaluation','Best Evaluator'],['topics','Best Table Topics']].map(([key,label])=>{
   const rows=tallyRows(r,key),total=rows.reduce((s,x)=>s+x.n,0);
   return `<section class="mx-cat"><h4>${label} <span>${total} ${total===1?'vote':'votes'}</span></h4>${rows.map(({c,n})=>{
    const out=c.timing?.qualified===false;
    return `<div class="mx-cand ${out?'is-out':''}"><span><b>${H(c.name)}</b>${out?`<small>${H(String(c.timing.label||'Over time').toLowerCase())} · not eligible</small>`:''}</span>
     <span class="mx-vc">${ico('minus',`One vote less for ${c.name}`,'vote',`${key}|${c.id}|-1`)}<b>${showCounts?n:'•'}</b>${ico('plus',`One vote more for ${c.name}`,'vote',`${key}|${c.id}|1`)}</span></div>`;
   }).join('')||`<p class="mx-note">${key==='topics'?'Add Table Topics speakers in Build.':'No candidates in this meeting.'}</p>`}</section>`;
  }).join('');
 host.querySelectorAll('.mx-cand.is-out [data-v$="|1"]').forEach(b=>b.disabled=true);
}
/* one vote more or less, kept in the same list of ballots the app already saves */
function vote(spec){
 const [category,id,by]=spec.split('|'),r=record();if(!r)return;
 const data=agendaMeetingToolData(r);
 if(by==='1'){
  const open=data.ballots.find(b=>!b[category]);
  if(open)open[category]=id;else data.ballots.push({id:`ballot-${Date.now()}`,prepared:'',evaluation:'',topics:'',[category]:id});
 }else{
  let i=data.ballots.length-1;while(i>=0&&data.ballots[i][category]!==id)i--;
  if(i<0)return;
  data.ballots[i][category]='';
  if(!data.ballots[i].prepared&&!data.ballots[i].evaluation&&!data.ballots[i].topics)data.ballots.splice(i,1);
 }
 saveData();renderMeetingBallot(r);syncAgendaPresentationResults(r);drawTally();
 $('mxTally').querySelector(`[data-v="${spec}"]`)?.focus({preventScroll:true});
}
function drawMeetingTools(){drawBar();drawTally();addNameChip();}

/* ---------- clicks ---------- */
function onClick(e){
 const b=e.target.closest?.('[data-mx]');if(!b||b.disabled)return;
 const act=b.dataset.mx,v=b.dataset.v,r=record();
 /* the app holds back its redraw while a prompt box in the board has the cursor */
 if(act==='count'||act==='numbers'||act.startsWith('tt-'))if($('agendaTableTopicsGrid')?.contains(document.activeElement))document.activeElement.blur();
 if(act==='tab')goTab(v);
 else if(act==='auto'){setAgendaVisualStyle('auto');drawAgenda();}
 else if(act==='flow'){agendaChooseMeetingFlowV448(v);drawAgenda();}
 else if(act==='fix')fix(warnings[Number(v)]||'');
 else if(act==='png')png();
 else if(act==='pdf')downloadCommunityAgendaPDFV413();
 else if(act==='print'){if(r&&!made(r)){generatedMeetingsV725.add(r.id);renderCommunityAgendaRecord();}printCommunityAgendaA4();}
 else if(act==='wa'){const text=r&&window.hdg767Roster?.(r);if(text)window.hdgCm.copyText(text,'Roster copied');}
 else if(act==='count'){agendaSetTopicPictureCount(v);drawTopics();}
 else if(act==='tt-import')$('ttmImportFile')?.click();
 else if(act==='numbers'){const m=board(r)?.mode==='numbers'?'pictures':'numbers';document.querySelector(`#v518TTMode [data-m="${m}"]`)?.click();drawTopics();}
 else if(act==='tt-clear'){agendaClearTopicPictureBoard();drawTopics();}
 else if(act==='tt-replace')$(`agendaTopicFile${picked}`)?.click();
 else if(act==='tt-move'&&r){const bd=board(r),j=picked+Number(v);if(j<0||j>=bd.count)return;[bd.items[picked],bd.items[j]]=[bd.items[j],bd.items[picked]];picked=j;saveBoard(r);drawTopics();}
 else if(act==='tt-delete'&&r){const bd=board(r);if(!filled(bd.items[picked])||!confirm('Remove this picture and prompt?'))return;bd.items[picked]={image:'',prompt:''};saveBoard(r);drawTopics();}
 else if(act==='sl-step'){chosen+=Number(v);drawStage();cards()[chosen]?.scrollIntoView({block:'nearest'});}
 else if(act==='present')present();
 else if(act==='pptx')exportClubMeetingPresentationPptx();
 else if(act==='full')$('meetingTimerScreen').classList.add('mx-full');
 else if(act==='type'){const f=$('meetingTimerManualForm');f.classList.toggle('mx-show');if(f.classList.contains('mx-show'))$('meetingTimerManualTime')?.focus();}
 else if(act==='addname'){smartTimerSetCategory('topics');$('smartTimerTopicName')?.focus();}
 else if(act==='preview')openGuestBallotDemo();
 else if(act==='candidate'){setBallotAdminView('setup');const n=$('meetingBallotFallbackName');n?.scrollIntoView({block:'center'});n?.focus({preventScroll:true});}
 else if(act==='counts'){showCounts=!showCounts;drawTally();$('mxTally').querySelector('[data-mx="counts"]').focus();}
 else if(act==='vote')vote(v);
}

/* ---------- show the right thing ---------- */
let installed=false,shownPanel='';
function install(){
 if(installed)return;installed=true;
 [installAgenda,installTopics,installSlides,installMeetingTools].forEach(f=>{try{f();}catch(e){console.error('v773',e);}});
}
function sync(){
 const on=active()&&(activeCommunityPanel==='overview767'||TOOL.has(activeCommunityPanel));
 document.body.classList.toggle('mx-on',on);
 if(!on){shownPanel='';return;}
 if(!build())return;
 install();
 const panel=activeCommunityPanel,r=record(),key=`${panel}:${r?.id||''}`;
 if(key!==shownPanel){
  if(panel==='ttm')picked=0;
  if(panel==='slides')chosen=0;
  showCounts=false;
 }
 shownPanel=key;
 try{
  if(panel==='agenda'&&ag)showAgendaTab();
  else if(panel==='ttm'&&tt){if(r)renderAgendaTableTopicsTool(r);drawTopics();}
  else if(panel==='slides'&&sl){if(r)renderAgendaPresentationPrototype(r,true);drawSlides();}
  else if(panel==='meetingTools'&&mt)drawMeetingTools();
 }catch(e){console.error('v773',e);}
 drawTop();
}
let queued=false;
const later=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;sync();});};
const show=window.showCommunityPanel;
window.showCommunityPanel=function(panel){const out=show.apply(this,arguments);sync();return out;};
const route=window.hdg767Route;
window.hdg767Route=function(){const out=route.apply(this,arguments);later();return out;};
new MutationObserver(later).observe($('community'),{attributes:true,attributeFilter:['hidden']});
/* the Overview redraws when a meeting is chosen there: keep the picker in step */
new MutationObserver(()=>{if(top&&active()&&activeCommunityPanel==='overview767')drawTop();}).observe($('communityPanelOverview767'),{childList:true,subtree:true});
window.addEventListener('resize',()=>{if(active()&&activeCommunityPanel==='agenda')fitPage();});
later();
})();
