// Disposable, network-disabled WebKit page only. Use the same synthetic __prep and
// 16-club fixture on both builds. Return only fingerprints, timing and counts.
window.parserChecks782=async function(runs=20){
  const wait=ms=>new Promise(done=>setTimeout(done,ms));
  const get=id=>document.getElementById(id);
  const check=(ok,label)=>{if(!ok)throw Error(label);};
  const hash=async value=>{
    const text=JSON.stringify(value,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?
      Object.fromEntries(Object.keys(v).sort().map(key=>[key,v[key]])):v);
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
    return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
  };
  await __prep();
  check(!__leak().visible,'privacy');
  const club=db.clubs.find(c=>c.name==='Palm Grove Toastmasters Club');
  check(club,'synthetic club required');
  db.database.meetingAgendaRecords=[];
  activeMeetingIdV725=null;
  location.hash='community';
  window._activateDashboardFromHash();
  await wait(500);
  showCommunityPanel('agenda');
  await wait(800);
  const area=get('agendaRosterPaste'),select=get('agendaImportClub');
  select.value=club.number;
  const input=[club.name+' Meeting Roster','Date: 13 November 2026','Time: 19:00 - 21:00 WIB',
    'Venue: Sample Hall','Theme: Open Skies','Word of the Day: soar','Roles:',
    'Timer: Sample Robin','Prepared Speakers','Speaker #1: Sample Lee','Title: Lift Off',
    'Project: L1P1 Ice Breaker','Evaluator: Sample Drew'].join('\n');
  // Keep the out-of-scope word dictionary deterministic and offline during redraw.
  const RealDate=window.Date,fetchBefore=window.fetch;
  window.fetch=async url=>{
    if(!String(url).includes('dictionaryapi.dev/api/v2/entries/en/'))throw Error('Unexpected request');
    return {ok:true,json:async()=>[{phonetic:'/sample/',meanings:[
      {partOfSpeech:'noun',definitions:[{definition:'A synthetic example.'}]}
    ]}]};
  };
  try{
    window.Date=class extends RealDate{
      constructor(...args){super(...(args.length?args:[RealDate.UTC(2026,11,31)]));}
      static now(){return RealDate.UTC(2026,11,31);}
    };
    area.value=input;
    area.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertFromPaste'}));
    await wait(850);
    const current=()=>communityAgendaCurrentRecord();
    check(current()?.theme==='Open Skies'&&current().clubNumber===club.number,'paste');
    const paste=await hash(current());
    const roster=hdg767Roster(current());
    check(roster.includes('Open Skies')&&roster.includes('Sample Lee'),'meeting tools');
    const times=[];
    for(let i=0;i<runs;i++){
      const title=i%2?'Open Skies':'Clear Skies';
      area.value=input.replace('Open Skies',title);
      const start=performance.now();
      parseAndSaveAgendaRoster();
      const editor=get('agendaEditTheme');
      editor.getBoundingClientRect();
      times.push(performance.now()-start);
      check(editor.value===title,'redraw');
      await wait(60);
    }
    times.sort((a,b)=>a-b);
    const redraw=(times[Math.floor((runs-1)/2)]+times[Math.floor(runs/2)])/2;
    const id=current().id;
    openCurrentMeetingPosterV725();
    await wait(350);
    const draft=db.ui.clubPosterGenerator;
    check(draft?.meetingRecordId===id&&draft.title==='Open Skies','poster');
    const poster=await hash(draft);
    openPosterMeetingInAgenda();
    await wait(400);
    select.value=club.number;
    loadAgendaWhatsAppExample();
    // Replace the built-in identities before its automatic import fires.
    area.value=area.value.replace(/^[^\n]+/,club.name+' Meeting Roster')
      .replace(/^(.*(?:arms|president|\(TOM\)|evaluator|topicsmaster|timer|operator|speaker #1)\s*:) .+$/gim,'$1 Sample River');
    await wait(850);
    check(current()?.theme==='The Price of Happiness'&&current().speakers.length,'example');
    const example=await hash(current());
    check(!__leak().visible,'privacy after callers');
    return {paste,poster,example,tools:await hash(roster),redraw,visible:__leak().visible};
  }finally{window.fetch=fetchBefore;window.Date=RealDate;}
};
