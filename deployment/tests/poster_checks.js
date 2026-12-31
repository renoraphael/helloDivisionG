// Run after poster_golden.js on a disposable origin with network and persistent storage disabled.
// Supply the unmodified shared(payload) from the community build for the serialization check.
window.posterChecks779=async function(shared, saved){
  const clubs=await posterFixtures779(),club=clubs[4],results={};
  const el=id=>document.getElementById(id),state=()=>db.ui.clubPosterGenerator;
  const tick=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const check=(name,ok)=>{results[name]=!!ok;window.progress=name;};
  const record={id:'fixture-meeting',clubNumber:club.number,meetingDate:'2027-01-12',
    theme:'Fixture theme',venue:'Sample Hall',startTime:'6:00 PM',endTime:'8:00 PM',
    roles:{tom:'Alex Sample'},speakers:[],wordOfDay:{word:'',definition:''},posterHints:{fee:'Fixture fee'},
    meetingSeriesV500:'fixture-workshop'};
  db.database.meetingAgendaRecords=[record];
  const chosen=()=>state()?.clubId===club.id&&state()?.meetingRecordId===record.id;
  const art=()=>document.querySelector('#clubPosterPreview svg');
  const open=()=>!el('club-posters').hidden&&!!art()&&chosen();
  posterGeneratorClubChanged(club.id);
  posterGeneratorMeetingChanged(record.id);
  await tick(100);
  check('sidebar',open());
  check('autofill',chosen()&&state().title===record.theme&&state().date===record.meetingDate&&
    state().v487Tom===record.roles.tom&&state().fee===record.posterHints.fee&&!!el('v500Series'));
  if(__leak().visible)throw Error('Private data visible');
  const short=[...document.querySelectorAll('#club-posters :is(button,input,select,summary),#tools768 button')]
    .filter(b=>{const r=(b.closest("label")||b).getBoundingClientRect();return r.width&&r.height&&(r.width<44||r.height<44);});
  results.width=[innerWidth,document.documentElement.scrollWidth];
  results.small=short.map(b=>[b.id||b.parentElement.className,Math.round(b.offsetWidth),Math.round(b.offsetHeight)]);
  const times=[];
  for(let i=0;i<20;i++){
    const value='Fixture theme '+i;
    el('clubPosterTitle').value=value;
    const t=performance.now();
    posterLiveSyncV357(false);
    if(!art()||state().title!==value)throw Error('Preview redraw failed');
    times.push(performance.now()-t);
  }
  times.sort((a,b)=>a-b);
  results.median=(times[9]+times[10])/2;
  const snapshot=JSON.parse(JSON.stringify({clubPosterGenerator:state(),posterHistoryV504:db.ui.posterHistoryV504}));
  if(saved){
    Object.assign(db.ui,JSON.parse(JSON.stringify(saved)));
    renderPosterGenerator(true);
    check('saved',Object.entries(saved).every(([k,v])=>JSON.stringify(db.ui[k])===JSON.stringify(v)));
  }
  check('localOnly',!('ui' in shared({updated:'test',ui:db.ui,database:{},settings:{}})));
  openPosterMeetingInAgenda();
  check('toAgenda',communityAgendaCurrentRecord()?.id===record.id);
  openCurrentMeetingPosterV725();
  await tick(120);
  check('fromAgenda',open());
  showCommunityPanel('poster');
  await tick(100);
  check('community',open());
  posterMeetingV725.open(record);
  posterRenderV483();
  check('workspace',open()&&Array.isArray(posterMeetingV725.changes()));
  renderPosterGenerator(false);
  check('calendar',open());
  renderPosterGenerator();
  check('parity',open());
  const draft=JSON.parse(JSON.stringify(state()));
  db.ui.memberPosterDraft=draft;
  db.ui.clubPosterGenerator={ratio:'4:5'};
  posterMeetingV725.open(record);
  check('resume',chosen()&&!db.ui.memberPosterDraft&&state().title===draft.title);
  setPosterGeneratorRatio('1:1');
  const square=state().ratio==='1:1';
  setPosterGeneratorRatio('4:5');
  document.querySelector('#v483Picker [data-layout="stc2025"]').click();
  check('ratioDesign',square&&state().ratio==='4:5'&&state().v483Layout==='stc2025'&&open());
  const pic=new File(['<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><circle cx="40" cy="40" r="24" fill="blue"/></svg>'],'sample.svg',{type:'image/svg+xml'});
  await posterBackgroundImageChangedV365(pic);
  await tick(300);
  const loaded=state().backgroundImage?.startsWith('data:image/');
  clearPosterBackgroundV365();
  await el('v483PersonUpload').onchange({target:{files:[pic]}});
  await tick(300);
  const person=state().personPhoto?.startsWith('data:image/');
  el('v483PersonClear').click();
  results.uploads=[loaded,person,!!state().backgroundImage,!!state().personPhoto];check('pictures',loaded&&person&&!state().backgroundImage&&!state().personPhoto);
  const click=HTMLAnchorElement.prototype.click;
  let png=false;
  try{
    HTMLAnchorElement.prototype.click=function(){png=this.download.endsWith('.png')&&this.href.startsWith('blob:');};
    await el('png768').onclick();
    for(let i=0;i<100&&!png;i++)await tick(100);
  }finally{HTMLAnchorElement.prototype.click=click;}
  await el('save768').onclick();
  const kept=chosen();
  el('review768').click();
  const reloaded=chosen();
  el('reset768').click();
  check('header',png&&kept&&reloaded&&!state().clubId);
  return {results,snapshot};
};

// Additional synthetic state checks. Run separately so the speed test always starts cold.
window.posterStateChecks779=async function(){
  const clubs=await posterFixtures779(),checks={};
  const normalize=()=>JSON.stringify(db.database.meetingAgendaRecords);
  const before=normalize();
  const opts=()=>[...document.querySelectorAll('#v483Picker [data-layout]')].map(b=>b.dataset.layout);
  const examples=[];
  for(const club of clubs){
    db.ui.clubPosterGenerator={clubId:club.id,kind:'meeting',ratio:'4:5',title:'Fixture theme',date:'2027-01-12'};
    renderPosterGenerator(true);
    const list=opts();
    examples.push(list);
    document.querySelector('#v483Picker [data-more]').click();
    if(new Set(opts()).size!==14)throw Error('Gallery does not contain all 14 designs');
  }
  checks.gallery=examples;
  checks.historyReadOnly=normalize()===before;
  const ui=db.ui;
  delete ui.posterGeneratorV354BlankMigrated;
  delete ui.posterAutomationV355Migrated;
  ui.clubPosterGenerator={clubId:clubs[0].id,title:'Old prototype'};
  renderPosterGenerator(true);
  checks.migrations=!!ui.posterAutomationV355Migrated&&!!ui.posterGeneratorV354BlankMigrated&&!ui.clubPosterGenerator.clubId;
  ui.clubPosterGenerator={clubId:clubs[4].id,logo:'old',title:'Keep this title',ratio:'1:1',v483Layout:'event'};
  renderPosterGenerator(true);
  const setup=ui.clubPosterGenerator;
  checks.transparentLogo=setup.logo==='toastmastersPosterGlobe'&&setup.title==='Keep this title'&&setup.ratio==='1:1';
  checks.leak=__leak().visible;
  return checks;
};
