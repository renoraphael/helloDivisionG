/* Agenda builder entry points, saved-data round trip, redraw time and console errors.
   Load agenda_golden.js first (made-up people and meetings), then this file, on the test server.

     await agendaChecks.run('v778')   posts checks-v778.json: pass/fail per check, and hashes of
                                      what was saved, so an old and a new build can be compared
     agendaChecks.narrow()            call with the window at 375×812: anything scrolling sideways? */
(()=>{
'use strict';
const K=()=>agendaGolden.kit;
const $=id=>document.getElementById(id);
const clone=v=>JSON.parse(JSON.stringify(v));
/* Time stamps differ from run to run; everything else must match. */
const stable=v=>JSON.stringify(v,(k,x)=>['importedAt','updatedAt','savedAt','linkedAt','lookedUpAt'].includes(k)?0:
  x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(n=>[n,x[n]])):x);
const current=()=>communityAgendaCurrentRecord();
const view=()=>$('agendaGeneratedView');

function open(record){
  db.database.meetingAgendaRecords=[record];
  activeMeetingIdV725=null;
  renderCommunityAgendaPrototype();
  if(selectCommunityAgendaMeeting(record.id)===false)throw new Error('could not open the meeting');
  const editor=$('agendaRecordEditorDisclosure');if(editor)editor.open=true;
}
const made=(variant,n=0)=>{const r=K().base(K().MADE_CLUBS[n]);r.id='zz-check-'+variant+'-'+n;K().VARIANTS[variant](r);return r;};

const CHECKS={
  async newMeeting(){
    db.database.meetingAgendaRecords=[];activeMeetingIdV725=null;renderCommunityAgendaPrototype();
    $('agendaImportClub').value=K().MADE_CLUBS[0].number;agendaClubChanged();
    createAgendaMeetingFromClub();await K().wait(150);
    const r=current();
    return {ok:!!r&&r.clubNumber===K().MADE_CLUBS[0].number,saved:r&&stable({...r,id:0,meetingDate:0,nextMeetingDate:0})};
  },
  async openSaved(){
    open(made('full'));await K().wait(150);
    return {ok:current()?.id==='zz-check-full-0'&&$('agendaEditTheme')?.value==='Fresh starts'};
  },
  /* every made-up shape: open it, save it without touching anything, compare what is stored */
  async roundTrip(){
    const saved={},changed={};
    for(const variant of Object.keys(K().VARIANTS)){
      const record=made(variant);open(record);await K().wait(30);
      saveAgendaRecordEditor();
      const after=clone(current());
      saved[variant]=stable(after);
      saveAgendaRecordEditor();
      if(stable(current())!==saved[variant])changed[variant]='second save differs from the first';
    }
    return {ok:!Object.keys(changed).length,changed,saved};
  },
  async designChoice(){
    open(made('full'));generateCommunityAgenda();await K().wait(100);
    const seen={};
    for(const d of [...K().DESIGNS,'auto','ubudClassic']){
      setAgendaVisualStyle(d);await K().wait(30);
      const page=view().querySelector('.agenda-a4-page');
      seen[d]=page?page.getAttribute('data-a4-template')||page.className:'none';
    }
    return {ok:!Object.values(seen).includes('none'),saved:stable(seen)};
  },
  async templateLibrary(){
    open(made('full'));setAgendaVisualStyle('auto');
    chooseAgendaLibraryTemplateV371('makassarGrid');await K().wait(300);
    const page=view().querySelector('.agenda-a4-page');
    const ok=!!page&&agendaVisualStyle(current())==='makassarGrid';
    setAgendaVisualStyle('auto');
    return {ok,saved:stable({prefs:db.database.agendaTemplatePrefs,library:db.database.agendaTemplateLibrary})};
  },
  async structure(){
    open(made('full'));setAgendaTemplate('regular2');await K().wait(100);
    /* the meeting format follows the speaker list, so the app may keep another value: compare old and new */
    return {ok:!!current().template,saved:current().template};
  },
  async wordOfDay(){
    const real=window.fetch;const asked=[];
    window.fetch=async url=>{asked.push(String(url));return new Response(JSON.stringify([{word:'harbour',phonetic:'/ˈhɑːbə/',
      phonetics:[{text:'/ˈhɑːbə/'}],meanings:[{partOfSpeech:'noun',definitions:[{definition:'A sheltered place for ships.'}]}]}]),{headers:{'Content-Type':'application/json'}});};
    try{
      open(made('noWord'));
      $('agendaEditWord').value='harbour';$('agendaEditWord').dispatchEvent(new Event('input',{bubbles:true}));
      agendaScheduleWordOfDayLookup();await K().wait(2500);
      const def=$('agendaEditWordDef').value,pron=$('agendaEditWordPron').value;
      return {ok:!!def,saved:stable({def,pron}),requests:asked.length};
    }finally{window.fetch=real;}
  },
  async topicPictures(){
    open(made('full'));showCommunityPanel('ttm');await K().wait(400);
    renderAgendaTableTopicsTool();
    agendaSetTopicPictureCount(4);await K().wait(300);
    const cards=$('agendaTableTopicsGrid')?.children.length||0;
    showCommunityPanel('agenda');await K().wait(200);
    return {ok:cards>=4,saved:String(cards)};
  },
  async meetingFlow(){
    open(made('full'));agendaChooseMeetingFlowV448(AGENDA_FLOW_B);await K().wait(150);
    return {ok:current().agendaFlow===AGENDA_FLOW_B||$('agendaEditFlow')?.value===AGENDA_FLOW_B,
      saved:stable([current().agendaFlow,current().agendaFlowChosenV490])};
  },
  async print(){
    open(made('full'));generateCommunityAgenda();await K().wait(150);
    const real=window.open;let written='';
    window.open=()=>({closed:true,document:{open(){},write(t){written+=t;},close(){}},addEventListener(){},focus(){},print(){},close(){}});
    try{printCommunityAgendaA4();await K().wait(200);}finally{window.open=real;}
    return {ok:written.includes('agenda-a4-page'),bytes:written.length};
  },
  async pdf(){
    open(made('full'));generateCommunityAgenda();await K().wait(150);
    const bytes=await K().pdfBytes();
    return {ok:!!bytes&&bytes.length>20000,bytes:bytes&&bytes.length};
  },
  /* the meeting slides, timer and ballot read the meeting through this */
  async meetingTools(){
    open(made('full'));
    const data=agendaMeetingToolData(current(),true);
    return {ok:!!data,saved:stable(data)};
  },
  async posters(){
    open(made('full'));showCommunityPanel('poster');await K().wait(500);
    const context=db.ui.sharedMeetingContext||{};
    const ok=context.agendaRecordId==='zz-check-full-0'||window.hdg767Current?.()?.id==='zz-check-full-0'||current()?.id==='zz-check-full-0';
    showCommunityPanel('agenda');await K().wait(200);
    return {ok};
  },
  /* 20 field changes, each saved and redrawn; median in ms */
  async redraw(){
    open(made('full'));generateCommunityAgenda();await K().wait(300);
    const times=[];
    for(let i=0;i<20;i++){
      $('agendaEditTheme').value='Theme number '+i;
      const t=performance.now();
      saveAgendaRecordEditor();
      view().offsetHeight;
      times.push(performance.now()-t);
    }
    times.sort((a,b)=>a-b);
    return {ok:true,medianMs:Math.round((times[9]+times[10])*5)/10};
  },
};

const api={
  async run(label){
    const errors=[],realError=console.error;
    console.error=(...a)=>{errors.push(a.map(String).join(' ').slice(0,200));realError.apply(console,a);};
    const onError=e=>errors.push(String(e.message||e.reason).slice(0,200));
    addEventListener('error',onError);addEventListener('unhandledrejection',onError);
    const results={label,checks:{},hashes:{}};
    try{
      K().fixtures();
      location.hash='community';window._activateDashboardFromHash?.();
      await K().wait(500);showCommunityPanel('agenda');await K().wait(800);
      for(const [name,check] of Object.entries(CHECKS)){
        api.at=name;
        try{
          const out=await check();
          if(out.saved!==undefined){
            results.hashes[name]=typeof out.saved==='string'?await K().sha(out.saved)
              :Object.fromEntries(await Promise.all(Object.entries(out.saved).map(async([k,v])=>[k,await K().sha(v)])));
            await K().post(`checks-${label}/${name}.json`,JSON.stringify(out.saved,null,1));
            delete out.saved;
          }
          results.checks[name]=out;
        }catch(e){results.checks[name]={ok:false,error:String(e&&e.stack||e).slice(0,300)};}
      }
    }finally{
      console.error=realError;removeEventListener('error',onError);removeEventListener('unhandledrejection',onError);
    }
    results.consoleErrors=errors;
    await K().post(`checks-${label}.json`,JSON.stringify(results,null,1));
    api.last=results;
    return {failed:Object.entries(results.checks).filter(([,c])=>!c.ok).map(([n])=>n),consoleErrors:errors.length,
      medianRedrawMs:results.checks.redraw?.medianMs};
  },
  narrow(){
    const wide=[...document.querySelectorAll('#communityPanelAgenda *')].filter(e=>{
      const r=e.getBoundingClientRect();
      return r.width&&r.right>innerWidth+1&&!e.closest('.agenda-a4-page')&&getComputedStyle(e).position!=='fixed';
    });
    return {width:innerWidth,pageScrollsSideways:document.documentElement.scrollWidth>innerWidth+1,
      outside:wide.length,first:wide.slice(0,5).map(e=>e.tagName+'.'+(e.getAttribute('class')||'').split(' ')[0]+'#'+e.id)};
  }
};
window.agendaChecks=api;
})();
