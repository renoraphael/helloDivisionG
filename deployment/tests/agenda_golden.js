/* Agenda builder golden cases: what every design produces for made-up meetings.
   Run on the old build first, then on the new one, and compare the hashes.

     await agendaGolden.run('v778')            all cases; posts golden-v778.json and each full output
     await agendaGolden.run('v781',{only:/^stc\//})
     agendaGolden.progress                     cases done so far

   Every case goes through the app's own routes: the screen render (with everything that wraps it),
   agendaA4HTML, the print page and the PDF download. People are made up, the clock is fixed and the
   saved lists are replaced, so run it only on a test origin (deployment/tests/agenda_serve.py).
   Before each run: clear that origin's storage
     (the server's /reset page does both and lands on the app).
   The result file holds hashes only; full outputs go to the server's out folder.
   A difference in `pdf` alone can be the browser's own drawing (seen once in 249: one letter broken,
   markup, layout and print page identical). Record that case again with {only:/…/} before
   treating it as a change. */
(()=>{
'use strict';
const DESIGNS=['stc','stcFlipped','bsc','btc','baliTnc','bintulu','btcClassic','mbtc2026','mbtc2025','makassarGrid'];
const RealDate=Date;
const NOW=RealDate.parse('2027-01-02T09:00:00+08:00');
const P=['Alex Rivera','Sam Santos','Jamie Novak','Robin Silva','Casey Okafor','Morgan Larsen','Taylor Moreau','Jordan Kovac',
  'Riley Haddad','Avery Iversen','Quinn Tanaka','Harper Weber','Rowan Costa','Sage Rivera','Devon Santos','Noor Novak','Remy Silva','Ellis Okafor'];
const LONG='Alexandria Bartholomea Vandersteen-Rivera de la Cruz, DTM';
const ROLE_KEYS=['saa','president','tom','ttm','ge','grammarian','ahCounter','timer','ballotCounter','tableTopicsEvaluator','registration','documentation','guestGreeter'];
const MADE_CLUBS=[
  {id:'zz-agenda-a',number:'99000001',name:'Zed Test Speakers Club',area:'G1',city:'Denpasar',island:'Bali'},
  {id:'zz-agenda-b',number:'99000002',name:'Zed Online Test Club',area:'G2',city:'',island:'',online:true,meetingMode:'Online'}];

/* BSC's "club support" line. Every made-up club carries this value; a build that still has a fixed
   name written into agendaBscExco gets that one row swapped for it at run time, so the name never
   reaches an output or a file. */
const SUPPORT='Harper Support';
function maskSupport(){
  const own=window.agendaBscExco;
  if(!own||own.masked||!own({}).some(r=>r[0]==='club support'))return false;
  window.agendaBscExco=function(record){return own.apply(this,arguments).map(r=>r[0]==='club support'?[r[0],SUPPORT]:r);};
  window.agendaBscExco.masked=true;
  return true;
}

const speaker=(i,extra)=>Object.assign({name:P[(i+9)%P.length],title:'A made-up talk number '+(i+1),pathway:'Presentation Mastery',level:'',
  projectNum:'1.'+(i%3+1),projectName:['Ice Breaker','Evaluation and Feedback','Researching and Presenting'][i%3],time:['4 - 6 minutes','5 - 7 minutes'][i%2],evaluator:P[(i+13)%P.length]},extra||{});
const talks=(n,extra)=>Array.from({length:n},(_,i)=>speaker(i,extra));

function base(club){
  const roles={};ROLE_KEYS.forEach((k,i)=>roles[k]=P[i%P.length]);
  return {clubNumber:club.number,clubName:club.name,area:club.area,meetingDate:'2027-01-12',nextMeetingDate:'2027-01-26',startTime:'7:00 PM',
    timezone:'WITA',venue:'Zed Hall, 12 Example Street',template:'regular4',theme:'Fresh starts',
    wordOfDay:{word:'Momentum',pronunciation:'moh-MEN-tum',definition:'The force that keeps something moving.'},
    speakers:talks(4),education:null,roles,source:{type:'club-defaults',importedAt:'2027-01-01T00:00:00.000Z'}};
}
const education={speaker:P[5],title:'Giving feedback that helps',time:'10 - 15 minutes'};
const VARIANTS={
  full:r=>{},
  empty:r=>{r.roles={};r.speakers=[];r.theme='';r.wordOfDay={word:'',pronunciation:'',definition:''};r.venue='';r.nextMeetingDate='';},
  longNames:r=>{for(const k of ROLE_KEYS)r.roles[k]=LONG;r.speakers=talks(4,{name:LONG,evaluator:LONG,title:'A very long made-up speech title that keeps going so that the line has to wrap more than once on the printed page'});},
  fiveSpeakers:r=>{r.template='regular5';r.speakers=talks(5);},
  oneSpeaker:r=>{r.template='regular1';r.speakers=talks(1);},
  twoSpeakers:r=>{r.template='regular2';r.speakers=talks(2);},
  threeSpeakers:r=>{r.template='regular3';r.speakers=talks(3);},
  education3:r=>{r.template='edu3';r.speakers=talks(3);r.education={...education};},
  education2:r=>{r.template='edu2';r.speakers=talks(2);r.education={...education,educationSeries:'Successful Club Series'};},
  installation:r=>{r.template='installation';r.speakers=talks(2);},
  marathon:r=>{r.template='marathon';r.speakers=talks(8);},
  manySpeakers:r=>{r.speakers=talks(9);},
  noSpeakers:r=>{r.speakers=[];},
  acting:r=>{r.roles.actingPresident=P[16];r.roles.actingSaa=P[17];},
  noEvaluators:r=>{r.speakers=talks(4,{evaluator:''});r.roles.ge='';r.roles.tableTopicsEvaluator='';},
  noWord:r=>{r.wordOfDay={word:'',pronunciation:'',definition:''};},
  longWord:r=>{r.wordOfDay={word:'Perspicacious',pronunciation:'per-spi-KAY-shus',definition:'Having a ready insight into things, shrewd and quick to understand what other people have not yet noticed, even when the clues are small.'};r.theme='A theme that is long enough to need a second line on every one of the ten designs';},
  manyTopics:r=>{r.tableTopicsPlannedSpeakers=12;r.breakDurationMinutes=15;},
  flowB:r=>{r.agendaFlow=AGENDA_FLOW_B;r.agendaFlowChosenV490=true;},
  flowC:r=>{r.agendaFlow=AGENDA_FLOW_C;r.agendaFlowChosenV490=true;},
  chineseNames:r=>{r.roles.tom='陈小明';r.roles.ge='王美丽 (Alex Wang)';r.speakers=talks(4,{name:'陈小明'});},
  tmPrefix:r=>{r.useTmPrefix=true;},
  noProjects:r=>{r.speakers=talks(4,{pathway:'',projectNum:'',projectName:'',title:''});},
  customProject:r=>{r.speakers=talks(4,{pathway:'Dynamic Leadership',projectNum:'3.2',projectName:'A project the list does not know',time:'18 - 22 minutes'});},
};

const sha=async data=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',typeof data==='string'?new TextEncoder().encode(data):data))]
  .slice(0,8).map(b=>b.toString(16).padStart(2,'0')).join('');
const pictures=new Map();
async function normalise(html){
  const found=[...new Set(html.match(/data:[^"'`)\s\\]{80,}/g)||[])];
  for(const uri of found){
    if(!pictures.has(uri))pictures.set(uri,'data:#'+await sha(uri));
    html=html.split(uri).join(pictures.get(uri));
  }
  return html.replace(/>\s+</g,'><').replace(/\s+/g,' ').trim();
}
const post=(name,body)=>fetch('/out?name='+encodeURIComponent(name),{method:'POST',body});
const wait=ms=>new Promise(r=>setTimeout(r,ms));

function layout(page){
  const o=page.getBoundingClientRect();
  return [page,...page.querySelectorAll('*')].map(e=>{
    const r=e.getBoundingClientRect(),s=getComputedStyle(e);
    const hidden=!r.width&&!r.height; /* a hidden element's "position" only follows the page scroll */
    return [e.tagName,e.getAttribute('class')||'',hidden?0:Math.round(r.x-o.x),hidden?0:Math.round(r.y-o.y),Math.round(r.width),Math.round(r.height),
      s.color,s.backgroundColor,s.fontFamily,s.fontSize,s.fontWeight,s.lineHeight,s.textAlign,s.borderTop,s.borderBottom,s.borderLeft,s.display,s.visibility].join('|');
  }).join('\n');
}

/* Names of real people in the build, kept only in memory to count any that reach an output. */
let realNames=[];
function peopleIn(o,out,depth=0){
  if(!o||typeof o!=='object'||depth>5)return out;
  for(const [k,v] of Object.entries(o)){
    if(typeof v==='string'){if(/name|director|speaker|president/i.test(k))out.push(v.trim().toLowerCase());}
    else peopleIn(v,out,depth+1);
  }
  return out;
}
/* The app holds several lists under two names (db.officerRecords is db.database.exco), so every
   list is changed in place: assigning a new one would leave real people behind the other name. */
const refill=(list,items)=>{if(list)list.splice(0,list.length,...items);};
function fixtures(){
  /* a run saves what it made up; the next one must start from the build's own data again */
  if((db.clubs||[]).some(c=>String(c.id).startsWith('zz-agenda')))throw new Error('clear this test origin\'s storage first, then reload');
  if(!realNames.length){
    const clubWords=new Set((db.clubs||[]).map(c=>String(c.name||'').trim().toLowerCase()));
    realNames=[...new Set(peopleIn([db.memberRecords,db.officerRecords,db.database.exco,db.database.members,db.database.leadershipTeams],[]))]
      .filter(n=>n.length>=8&&n.includes(' ')&&!clubWords.has(n));
  }
  const clubs=(db.clubs||[]).filter(c=>!String(c.id).startsWith('zz-agenda'));
  for(const list of new Set([db.clubs,db.database.clubs]))refill(list,clubs.concat(MADE_CLUBS.map(c=>({...c}))));
  for(const c of db.clubs)c.clubSupport=SUPPORT;
  maskSupport();
  const matched={};
  for(const d of DESIGNS)matched[d]=clubs.find(c=>agendaClubStyleMatchV374({clubNumber:c.number,clubName:c.name})===d)||null;
  const offices=['President','VP Education','VP Membership','VP Public Relations','Secretary','Treasurer','Sergeant at Arms'];
  const officers=db.clubs.flatMap((c,n)=>offices.map((role,i)=>({id:`zz-exco-${n}-${i}`,name:P[(i+2)%P.length],role,position:role,clubNumber:c.number,clubName:c.name,area:c.area,past:false,status:'current'})));
  for(const list of new Set([db.officerRecords,db.database.exco]))refill(list,officers);
  for(const list of new Set([db.memberRecords,db.database.members]))refill(list,[]);
  db.database.agendaTemplatePrefs={};
  db.database.agendaTemplateLibrary=[];
  db.ui.activeDashboardUser='division';
  return matched;
}

/* The PDF button saves a file through its own link. Catch the blob and stop the click, so
   a test run never downloads anything or opens a save dialog. */
async function pdfBytes(){
  const click=HTMLAnchorElement.prototype.click,make=URL.createObjectURL;let blob=null;
  URL.createObjectURL=b=>{if(b&&b.type==='application/pdf')blob=b;return make.call(URL,b);};
  HTMLAnchorElement.prototype.click=function(){if(this.hasAttribute('download'))return;return click.apply(this,arguments);};
  try{await window.downloadCommunityAgendaPDFV413();}finally{HTMLAnchorElement.prototype.click=click;URL.createObjectURL=make;}
  if(!blob)return null;
  /* no time stamp or id may reach the hash (today's PDF has none) */
  const bytes=new Uint8Array(await blob.arrayBuffer());
  let text='';for(let i=0;i<bytes.length;i+=32768)text+=String.fromCharCode.apply(null,bytes.subarray(i,i+32768));
  text=text.replace(/\/(CreationDate|ModDate)\s*\([^)]*\)/g,'/$1 ()').replace(/\/ID\s*\[[^\]]*\]/g,'/ID []');
  return Uint8Array.from(text,c=>c.charCodeAt(0));
}

async function one(key,record,design,options){
  db.database.meetingAgendaRecords=[record];
  activeMeetingIdV725=record.id;
  generatedMeetingsV725.clear();generatedMeetingsV725.add(record.id);
  setAgendaVisualStyle(design);
  renderCommunityAgendaRecord();
  await document.fonts.ready;await wait(options.settle);
  const view=document.getElementById('agendaGeneratedView');
  const page=view.querySelector('.agenda-a4-page');
  if(!page)throw new Error('no A4 page on screen');
  const out={};
  out.markup=await normalise(agendaA4HTML(record));
  out.screen=await normalise(view.innerHTML);
  /* the preview is zoomed to fit its card by a later task; measure the page at full size so the result does not race it */
  const zoom=view.style.zoom;view.style.zoom='1';
  out.layout=layout(page);
  view.style.zoom=zoom;
  const print=agendaStandalonePrintHtmlV375(page);
  const body=print.slice(print.indexOf('<body'),print.lastIndexOf('</body>')).replace(/<(script|style)\b[\s\S]*?<\/\1>/g,'');
  out.print=await normalise(body);
  const seen=[out.markup,out.screen,out.print].join(' ').replace(/<[^>]*>/g,' ').toLowerCase();
  const leaks=realNames.filter(n=>seen.includes(n)).length;
  const hashes={};
  if(leaks)hashes.leaks=leaks;
  for(const k of Object.keys(out)){hashes[k]=await sha(out[k]);}
  if(options.full)await post(`${options.label}/${key.replace('/','.')}.txt`,Object.entries(out).map(([k,v])=>'## '+k+'\n'+v).join('\n\n'));
  if(options.pdf){
    const bytes=await pdfBytes();
    if(!bytes)throw new Error('no PDF made');
    hashes.pdf=await sha(bytes);
    if(options.full)await post(`${options.label}/${key.replace('/','.')}.pdf`,bytes);
  }
  return hashes;
}

const api={progress:0,total:0,designs:DESIGNS,variants:Object.keys(VARIANTS),
  /* for agenda_checks.js, which uses the same made-up people and meetings */
  kit:{fixtures,base,VARIANTS,MADE_CLUBS,DESIGNS,SUPPORT,pdfBytes,normalise,sha,post,wait,NOW},
  async run(label,opts={}){
    const options={label,pdf:true,full:true,settle:60,only:null,...opts};
    /* the preview is scaled to the window, so layout and fitted text depend on the width */
    if(innerWidth!==1280)throw new Error('set the window to 1280×800 first (it is '+innerWidth+' wide)');
    /* fonts load on first use; without this a case's line widths depend on which cases ran before it */
    await Promise.all([...document.fonts].map(f=>f.load().catch(()=>{})));
    const keep={Date:window.Date,style:typeof agendaVisualStyleChoice==='string'?agendaVisualStyleChoice:'auto'};
    class FixedDate extends RealDate{
      constructor(...a){if(a.length)super(...a);else super(NOW);}
      static now(){return NOW;}
    }
    const result={label,app:document.title,width:innerWidth,cases:{},errors:{}};
    const onError=e=>{result.errors['page:'+Object.keys(result.errors).length]=String(e.message||e.reason);};
    addEventListener('error',onError);addEventListener('unhandledrejection',onError);
    window.Date=FixedDate;
    try{
      const matched=fixtures();
      result.ownClub=DESIGNS.filter(d=>matched[d]);
      result.realNamesChecked=realNames.length;
      location.hash='community';window._activateDashboardFromHash?.();
      await wait(500);showCommunityPanel('agenda');await wait(800);
      /* plus the automatic choice (picks by club) and the old name that opens as stcFlipped */
      const extra=[...DESIGNS.filter(d=>matched[d]).map(d=>['auto','full-'+d,0,d,'full']),['auto','full-madeClub',1,null,'full'],
        ['ubudClassic','full',0,'stcFlipped','full']];
      const cases=DESIGNS.flatMap(d=>Object.keys(VARIANTS).map((v,i)=>[d,v,i,d,v])).concat(extra)
        .filter(([d,v])=>!options.only||options.only.test(d+'/'+v));
      api.total=cases.length;api.progress=0;
      for(const [design,variant,i,clubOf,shape] of cases){
        const key=design+'/'+variant;
        /* even cases on the club the design belongs to, odd ones on a made-up club */
        const club=(i%2===0&&matched[clubOf])||MADE_CLUBS[(i>>1)%2];
        const record=base(club);record.id=`zz-golden-${design}-${variant}`;
        VARIANTS[shape](record);
        try{result.cases[key]=await one(key,record,design,options);}
        catch(e){result.errors[key]=String(e&&e.stack||e).slice(0,300);}
        api.progress++;
      }
    }finally{
      window.Date=keep.Date;
      removeEventListener('error',onError);removeEventListener('unhandledrejection',onError);
    }
    await post(`golden-${label}.json`,JSON.stringify(result,null,1));
    api.last=result;
    return {cases:Object.keys(result.cases).length,errors:Object.keys(result.errors).length};
  }
};
window.agendaGolden=api;
})();
