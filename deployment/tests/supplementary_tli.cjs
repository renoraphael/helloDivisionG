// Exercise the normal session card and save functions in a private v677 build.
const fs = require('node:fs');
const vm = require('node:vm');

const fixture = `
const normalize = value => String(value||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const normalized = normalize;
const norm = normalize;
const n = value => Number(value)||0;
const num = n;
const H = String;
const MONTHS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const vals = {v663TType:'Supplementary TLI',v663TRound:'tli2',v663TName:'Club Officer Training 2 - Makassar',
  v663TAreas:'G1',v663TDate:'2026-12-05',v663TOff:'6'};
const val = name => vals[name]||'';
const $i = name => name === 'v663TRound';
const segVal = () => 'Completed';
const invalid = (_d,_tab,_id,text) => { throw Error(text); };
const updateOfficerCounts = () => {};
const saveData = () => {};
const render = () => {};
const toast = () => {};
const legacy = {id:'tli-supp-makassar',type:'Supplementary TLI',name:'Supplementary TLI — Makassar',
  city:'Makassar',date:'2026-09-07'};
const event = {id:'event2',type:'Supplementary TLI',name:vals.v663TName,status:'Completed',
  city:'Makassar',date:vals.v663TDate,areas:'G1',officers:6};
const main = {type:'Main TLI',name:'Main TLI 2 — Surabaya',status:'Completed',areas:'G1'};
const a = {name:'Synthetic One', clubNumber:'00001234', memberId:'001', area:'G1',tli2:true};
const b = {name:'Synthetic Two', clubNumber:'00001234', memberId:'002', area:'G1'};
const db = {tlis:[legacy,event],officerRecords:[a,b],meta:{tliCenterV252Applied:true}};
let assertions=0;
function assert(ok,message){ if(!ok)throw Error(message); assertions++; }
`;

const checks = `
assert(roundOf(main)==='tli2','main round remains fixed');
assert(roundOf(event)==='tli2','numbered officer training opens as TLI 2');
assert(roundOf({...event,round:'tli1'})==='tli1','saved explicit round takes precedence');
assert(roundOf({...event,round:'none'})==='', 'explicit no credit prevents inference');
assert(tliCard(event,false).includes('Attendance</button>'),'supplementary card has Attendance');
assert(tliCard({...event,name:'Unnumbered training'},false).includes('Attendance</button>'),'unassigned session lets the user select a round');
assert(tliSemanticSlot(event)===''&&tliSemanticSlot(legacy)==='supp-makassar','the old and new Makassar sessions are distinct');
reconcileTliDatabaseV252();
assert(db.tlis.includes(legacy)&&db.tlis.includes(event),'reconciliation preserves both events');
const ka=tliAttendancePersonKey(a)+'|tli2',kb=tliAttendancePersonKey(b)+'|tli2';
const people=[{key:tliAttendancePersonKey(a)},{key:tliAttendancePersonKey(b)}];
const dialog=(initial,changes,shown=people)=>({__fixedRound:'',__sessionAttendance:initial,
  __att0:new Map([[ka, initial[ka]??null],[kb,initial[kb]??null]]),__att:new Map(changes),
  __people:shown,__recs:new Map([[ka,[a]],[kb,[b]]]),close(){}});
saveTli(dialog({},[[ka,false],[kb,true]]),event);
const saved=db.tlis.find(t=>t.id===event.id);
assert(saved.officerAttendance[ka]===false&&saved.officerAttendance[kb]===true,'saved session has independent responses');
assert(saved.officers===6,'preserves historical aggregate when adding a partial checklist');
assert(a.tli2===true&&b.tli2===undefined,'supplementary save leaves Main data intact');
assert(tliOfficerRoundCredit(a,'tli2')===true,'missing this session keeps a prior credit');
assert(tliOfficerRoundCredit(b,'tli2')===true,'confirmed attendance earns TLI 2 credit');
assert(tliOfficerRoundCredit(b,'tli1')===null,'TLI 1 is unaffected');
assert(coverage('tli2',['G1']).done===2,'overall counts include credit from both sessions');
saveTli(dialog(saved.officerAttendance,[[kb,null]],[]),saved);
assert(db.tlis.find(t=>t.id===event.id).officerAttendance[kb]===true,'officers outside the current scope are preserved');
saveTli(dialog(saved.officerAttendance,[[kb,null]]),saved);
assert(tliOfficerRoundCredit(b,'tli2')===null,'clearing this session removes only its credit');
assert(tliOfficerRoundCredit(a,'tli2')===true,'clearing another officer leaves Main attendance intact');
assertions;
`;

function section(html, start, stop) {
  const first=html.indexOf(start);
  const last=html.indexOf(stop, first+start.length);
  if(first<0||last<0)throw Error('Missing build source: '+start);
  return html.slice(first,last);
}
const editorChecks = `
assert(tliTimeValue('1:30 PM')==='13:30'&&tliTimeValue('12 am')==='00:00','converts 12-hour times');
assert(tliTimeValue('0900')==='09:00'&&tliTimeValue('9:5')==='09:05','supports compact and normal time entry');
assert(tliTimeValue('25:00')===''&&tliTimeValue('12:78 PM')==='', 'rejects invalid times');
assert(tliDateValue('2028-02-29')==='2028-02-29'&&tliDateValue('2027-02-29')==='', 'validates actual calendar date');
assert(tliCityMatches('mak',['Makassar','Makab Town'])[0].city==='Makassar','District 87 suggestions outrank other matches');
assert(tliCityMatches('ku',['Kuday','Kuching'])[0].district,'prioritizes district localities across divisions');
assert(tliCityMatches('ud',['Udon Thani'])[0].city==='Ubud','district match takes priority over non-district prefix');
assert(tliCityMatches('Paris',['Paris'])[0].city==='Paris','offers previously used cities outside the district');
event.island='Legacy region';
db.tlis=[event];
vals.v663TCity='A custom city';
vals.v663TStart='11:45 AM';
vals.v663TEnd='1:30 PM';
saveTli(dialog({},[]),event);
assert(db.tlis[0].start==='11:45'&&db.tlis[0].end==='13:30','normalizes entered time on save');
assert(db.tlis[0].city==='A custom city'&&db.tlis[0].island==='Legacy region','free city entry and legacy region survive save');
assertions;
`;

const inputs=process.argv.slice(2);
if(!inputs.length)throw Error('Supply at least one private HTML build.');
for(const path of inputs){
  const html=fs.readFileSync(path,'utf8');
  const newFields=html.includes('const tliDistrictLocalities =');
  const code=fixture+
    (newFields?section(html,'const tliDistrictLocalities =','function openTli('):'')+
    section(html,'function supplementaryTliRound(', 'function tliCountdownLabel(')+
    section(html,'const TLI_STATUS=', 'function tliPick(')+
    section(html,'function attRound(', 'function renderAttendance(')+
    section(html,'function saveTli(', '/* ---------- Contests ---------- */')+
    section(html,'function dateBlock(', 'function renderTlisV663(')+checks+(newFields?editorChecks:'');
  console.log(require('node:path').basename(path)+': '+vm.runInNewContext(code)+' checks passed');
}
