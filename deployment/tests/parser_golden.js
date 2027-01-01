// Run once per disposable, network-disabled browser after the synthetic __prep helper.
// Pass the 25 saved texts as a file -> text map. Only digests, labels and flags leave the page.
window.parserGolden782=async function(rosters,expected=null,runs=0){
  await __prep();
  if(__leak().visible)throw Error('Privacy check failed');
  const names=['Bali Toastmasters Club','Surabaya Toastmasters Club','Magical-Bali','Bali Speakers Club','Makassar Toastmasters Club'];
  db.clubs=db.database.clubs=names.map((name,i)=>({
    id:'fixture-'+i,number:String(98001+i),area:'G1',name,publicProfile:{
      extraSchedules:[{title:'Fixture Workshop',location:'Sample Hall',schedule:'Monday'}]
    }
  }));
  db.database.meetingAgendaRecords=[];
  db.memberRecords=db.database.memberships=[];
  db.officerRecords=db.database.exco=[];
  const select=document.getElementById('agendaImportClub');
  const variants={
    original:s=>s,
    windows:s=>s.replace(/\r?\n/g,'\r\n'),
    android:s=>'31/12/2026, 08:15 - Sample Sender: '+s,
    iphone:s=>'[31/12/2026, 08:15:00] Sample Sender: '+s,
    marks:s=>s.replace(/^(.+)$/gm,'*_$1_*'),
    emoji:s=>s.replace(/^(?=\S)/gm,'🎤 '),
    spacing:s=>s.replace(/\n/g,'\n\n\n'),
    missingRole:s=>s.replace(/^.*\b(?:tom|toastmaster of the meeting|saa|timer|pengatur waktu|ttm|ge|grammarian|ah counter|pencatat waktu)\b[^\n]*$/im,''),
    missingDate:s=>s.replace(/^.*(?:\b20\d\d\b|\b\d{1,2}[./-]\d{1,2}[./-]\d{2}\b).*$/gm,'')
  };
  const groups=Object.entries(variants).map(([group,transform])=>[group,
    Object.keys(rosters).sort().map(file=>[file.split('-')[0]+'/'+group,transform(rosters[file])])]);
  if(groups[0][1].length!==25)throw Error('Expected all 25 source fixtures');
  const other=['',' ','\n','Hello!','Thanks','👍','See you Thursday','What time is lunch?',
    'Subject: Travel\nPlease confirm the itinerary.','Reminder: the room is upstairs.',
    'Join us for a guest night!','New year, new skills.','PO number 1234','12:30 PM',
    'I can help next week','Notes from yesterday','Meeting moved to Friday','TOM',
    'Coffee or tea?','[08:30] Sample: All good','Subject: Schedule\nThe report is ready.',
    'Selamat pagi','Sampai jumpa','Schedule\tTime','1. Bring a notebook','Save the date!',
    'Club poster','Photo album','Project update','🗓️ 3 January 2027','Lunch is ready','...'];
  const stable=(key,value)=>value&&typeof value==='object'&&!Array.isArray(value)?
    Object.fromEntries(Object.keys(value).sort().map(k=>[k,value[k]])):value;
  const RealDate=window.Date, enrich=window.agendaEnrichWithClubDefaults,resolve=window.resolveMemberIdentity;
  const results=[],times={};
  const parse=raw=>{if(select)select.value='';return agendaMeetingFromWhatsApp(raw);};
  const median=values=>{
    values.sort((a,b)=>a-b);
    return (values[Math.floor((values.length-1)/2)]+values[Math.floor(values.length/2)])/2;
  };
  try{
    // Keep date-derived IDs and importedAt in the exact comparison.
    window.Date=class extends RealDate{
      constructor(...args){super(...(args.length?args:[RealDate.UTC(2026,11,31,0,0)]));}
      static now(){return RealDate.UTC(2026,11,31,0,0);}
    };
    window.agendaEnrichWithClubDefaults=()=>{};
    window.resolveMemberIdentity=()=>null;
    for(const [,cases] of groups)for(const [id,text] of cases){
      results.push({id,looks:!!agendaLooksLikeWhatsApp(text),json:JSON.stringify(parse(text),stable)});
    }
    other.forEach((text,i)=>results.push({id:'other/'+i,looks:!!agendaLooksLikeWhatsApp(text)}));
    const total=[];
    for(let i=0;i<runs;i++){
      const start=performance.now();
      for(const [group,cases] of groups){
        const t=performance.now();
        for(const [,text] of cases)parse(text);
        (times[group]??=[]).push(performance.now()-t);
      }
      total.push(performance.now()-start);
    }
    if(runs)times.total=total;
  }finally{
    window.Date=RealDate;
    window.agendaEnrichWithClubDefaults=enrich;
    window.resolveMemberIdentity=resolve;
  }
  const rows=await Promise.all(results.map(async({id,looks,json})=>{
    if(json===undefined)return {id,looks};
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(json));
    return {id,looks,sha256:Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')};
  }));
  if(expected){
    if(expected.length!==rows.length)throw Error('Case count changed');
    for(const [i,r] of rows.entries()){
      const e=expected[i];
      if(e.id!==r.id||e.looks!==r.looks||e.sha256!==r.sha256)throw Error('Mismatch at '+r.id);
    }
  }
  return {rows,medians:Object.fromEntries(Object.entries(times).map(([g,t])=>[g,median(t)])),leak:__leak().visible};
};
