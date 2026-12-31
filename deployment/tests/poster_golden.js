// Disposable offline browser only. Install the synthetic __prep and __leak helpers first.
window.posterFixtures779 = async function () {
  await __prep();
  const names=['Fixture Magical','Fixture Bali Speakers','Fixture Bali Trainers','Bali Toastmasters Fixture',
    'Fixture Surabaya','Fixture Bahasa','Fixture Eagle','Fixture Makassar','Fixture Canggu',
    'Fixture River','Fixture Grove','Fixture Online'];
  db.clubs=db.database.clubs=names.map((name,i)=>({
    name,number:String(99000+i),id:'c'+(99000+i),area:'G1',
    publicProfile:{meetingMode:i===11?'Online':'Hybrid',meetingSchedule:'Every Tuesday',
      extraSchedules:[{title:'Fixture Workshop',schedule:'Every Monday'}]}
  }));
  db.database.meetingAgendaRecords=[];
  db.ui={activeDashboardUser:'division',posterGeneratorV354BlankMigrated:true,posterAutomationV355Migrated:true};
  history.replaceState(null,'','#club-posters');
  _activateDashboardFromHash();
  await new Promise(resolve=>setTimeout(resolve,250));
  await document.fonts.ready;
  if(__leak().visible)throw Error('Visible private record');
  return db.clubs;
};
window.posterGolden779 = async function (first=0,last=Infinity) {
  const clubs=await posterFixtures779();
  const generic=['halves','banner','phototop','minimal','datehero'];
  const rules=['mbtc split','minimal','field','field phototop typo banner','event stc2025',
    'pill fullbleed','fullbleed','split','phototop'];
  const cases=[];
  for(const [index,club] of clubs.entries()){
    const seed=[...club.number].reduce((n,c)=>n+c.charCodeAt(0),0);
    const designs=rules[index]?.split(' ')||[0,1,2].map(i=>generic[(seed+i)%5]);
    for(const design of designs)for(const ratio of ['4:5','1:1']){
      for(const kind of ['meeting','open-house','special','membership','networking','speaker']){
        cases.push({club,design,ratio,kind});
      }
    }
  }
  const picture='data:image/svg+xml;base64,'+btoa('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80"><rect width="120" height="80" fill="#004165"/><circle cx="40" cy="40" r="28" fill="#F2DF74"/></svg>');
  const extras={background:{backgroundImage:picture},featured:{speakerName:'Alex Sample',speakerRole:'Host',personPhoto:picture},
    registration:{registerUrl:'https://example.org/join'},series:{},longContact:{contactName:'Sample Event Registration and Membership Coordinator',contactValue:'+12025550101'},
    fee:{feeMember:'12000',feeGuest:'23000'},onlineFee:{feeMember:'12000',feeGuest:'23000',feeOnline:'8000'}};
  for(const [extra,values] of Object.entries(extras))cases.push({club:clubs[4],design:extra==='longContact'?'split':'stc2025',ratio:'4:5',kind:'meeting',extra,values});
  // Available via "more templates", outside the nine automatic rules.
  for(const ratio of ['4:5','1:1'])for(const kind of ['meeting','open-house','special','membership','networking','speaker'])
    cases.push({club:clubs[0],design:'question',ratio,kind});
  const digest=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('');
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
  const results=[],click=HTMLAnchorElement.prototype.click;
  let download;
  HTMLAnchorElement.prototype.click=function(){
    if(!this.download.endsWith('.png'))throw Error('Unexpected download');
    download=this.href;
  };
  try{
    for(const {club,design,ratio,kind,extra,values} of cases.slice(first,last)){
      const name=[club.number,design,ratio,kind,extra].filter(Boolean).join('/');
      window.progress=name;
      const online=club===clubs[11];
      db.ui.posterSeriesV500={[club.id]:{active:extra==='series'?'fixture-workshop':'',names:{},stash:{}}};
      const state=db.ui.clubPosterGenerator={clubId:club.id,kind,ratio,v483Layout:design,v637MbtcApplied:true,
        tmLogo:'globe',title:'A New Horizon',subtitle:'Practice together',date:'2027-01-12',time:'18:00',
        endTime:'20:00',formatLabel:online?'Online':'Hybrid',venue:online?'':'Fixture Hall',
        registerUrl:online?'https://example.org/online':'',...values};
      renderPosterGenerator(true);
      await document.fonts.ready;
      const preview=document.querySelector('#clubPosterPreview svg');
      if(!preview)throw Error('Missing preview '+name);
      await Promise.all([...preview.querySelectorAll('image')].map(async node=>{
        const img=new Image();img.src=node.href.baseVal;await img.decode();
      }));
      download=null;
      await exportClubPosterPng();
      if(!download)throw Error('Missing PNG '+name);
      const current=db.ui.clubPosterGenerator;
      if(current.v483Layout!==design||current.kind!==kind||current.ratio!==ratio||current.clubId!==club.id)
        throw Error('Setup changed '+name);
      // The Minimal template uses a random four-character suffix for its tint filter.
      const markup=document.querySelector('#clubPosterPreview svg').outerHTML
        .replace(/(id="|url\(#)ti1[a-z0-9]{4}(?=["\)])/g,'$1ti1');
      const img=new Image();img.src=download;await img.decode();
      canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
      ctx.drawImage(img,0,0);
      const rgba=ctx.getImageData(0,0,canvas.width,canvas.height).data;
      results.push({name,markup:await digest(new TextEncoder().encode(markup)),pixels:await digest(rgba)});
    }
    return results;
  }finally{HTMLAnchorElement.prototype.click=click;canvas.width=0;}
};

// Pass the parsed baseline and one or more concatenated batches, in their original order.
window.comparePosters779=function(expected,actual){
  if(expected.length<200||actual.length!==expected.length)throw Error('Incomplete case list');
  const seen=new Set(),markup=[],pixels=[];
  expected.forEach((row,index)=>{
    const candidate=actual[index];
    if(row.name!==candidate.name||seen.has(row.name))throw Error('Case order or duplicate at '+index);
    seen.add(row.name);
    if(row.markup!==candidate.markup)markup.push(row.name);
    if(row.pixels!==candidate.pixels)pixels.push(row.name);
  });
  return {count:seen.size,markup,pixels};
};
