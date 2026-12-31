/* v774: the website reads and saves through the new tables (database stages 3-6).
   The shared record is still read and written as before, until stage 7.
   Which copy wins: a table row an app has saved (updated_by is set) wins. A row still as copied on
   31 December 2026 is not applied: the copy equalled the shared record, so any difference since then
   is a newer shared-record edit (an older app version writes only there). */
(()=>{
'use strict';
const cloud=window.HDGCloud,api=cloud&&cloud.tables;
if(!api||!cloud.queue)return;
const DIVISION='G',CACHE='hdg-data-v1',RPC='/rest/v1/rpc/';
const KEPT_ELSEWHERE=new Set(['id','number','area','name','city']);
const DIRECTORY={meetingSchedule:['meeting_schedule'],publicLocation:['venue','published_venue_address'],phone:['public_phone'],officialUrl:['website_url'],restriction:['membership_restrictions']};
const TABLES={
 hdg_clubs:{key:'club_number',path:()=>'hdg_clubs?select=club_number,name,city,details,updated_at,updated_by&order=club_number'},
 hdg_club_leader_fields:{key:'id',path:()=>`hdg_club_leader_fields?select=id,club_number,year_start,field,value,updated_at,updated_by&year_start=eq.${year()}&order=id`},
 hdg_leader_records:{key:'id',keep:r=>r.kind==='visit_report'&&r.division_code===DIVISION,
  path:()=>`hdg_leader_records?select=id,kind,year_start,division_code,area_code,club_number,title,occurred_on,details,updated_at,updated_by&kind=eq.visit_report&division_code=eq.${DIVISION}&order=id`},
 hdg_agenda_templates:{key:'id',keep:r=>!r.deleted_at,path:()=>'hdg_agenda_templates?select=id,name,scope,club_number,details,version,updated_at&deleted_at=is.null&order=id'}
};
let data=null,base=null,running=null,again=false,saved=false,pushing=Promise.resolve();
const derived=new Map(); /* District 87 profile fields filled from the club directory; never saved */

const year=()=>{const d=new Date();return d.getFullYear()-(d.getMonth()<6?1:0);};
const num=v=>String(v??'').trim().replace(/^0+/,'');
const isNum=v=>/^[1-9]\d*$/.test(v);
const canon=v=>Array.isArray(v)?'['+v.map(canon).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).filter(k=>v[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+canon(v[k])).join(',')+'}':JSON.stringify(v===undefined?null:v);
const clone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
const list=v=>Array.isArray(v)?v:[];
const clubs=()=>list(db?.database?.clubs);
const reports=()=>list(db?.database?.reports);

/* What the screens can change, as the app holds it now. */
function snapshot(){
 const out={clubs:{},reports:{}};
 for(const c of clubs()){
  const n=num(c.number);if(!isNum(n))continue;
  const fields=out.clubs[n]={};
  for(const [k,v] of Object.entries(c))if(v!==undefined&&v!==null)fields[k]=canon(v);
 }
 for(const r of reports())if(r&&r.type==='clubVisit'&&r.id)out.reports[r.id]=canon(r);
 return out;
}

/* ---------- account ---------- */
async function request(path,body){
 const uid=api.account();
 if(!uid||(data&&data.uid!==uid))throw Object.assign(new Error('Account changed'),{status:401});
 const result=await api.request(path,body);
 if(api.account()!==uid)throw Object.assign(new Error('Account changed'),{status:401});
 return result;
}
async function cacheRead(uid){
 try{const hit=await (await caches.open(CACHE)).match('https://hdg.invalid/data/'+uid);return hit?await hit.json():null;}catch(_){return null;}
}
async function cacheWrite(){
 if(!data||api.account()!==data.uid)return;
 try{await (await caches.open(CACHE)).put('https://hdg.invalid/data/'+data.uid,new Response(JSON.stringify(data)));}catch(_){}
}

/* ---------- download: everything once, then only what changed ---------- */
async function all(path){
 const out=[];
 for(let at=0;;at+=1000){
  const page=await request(`/rest/v1/${path}&limit=1000&offset=${at}`);
  out.push(...page);if(page.length<1000)return out;
 }
}
const byKey=(name,rows)=>Object.fromEntries(rows.filter(TABLES[name].keep||(()=>true)).map(r=>[String(r[TABLES[name].key]),r]));
async function full(name){data.rows[name]=byKey(name,await all(TABLES[name].path()));}
async function download(){
 let answer=data.asOf?await request(RPC+'hdg_changes_since',{p_since:new Date(Date.parse(data.asOf)-60000).toISOString()}):null;
 if(!answer||answer.full){
  /* the time is taken before the reads, so nothing saved during them is missed */
  answer=answer||await request(RPC+'hdg_changes_since',{p_since:null});
  for(const name of Object.keys(TABLES))await full(name);
 }else{
  for(const [name,table] of Object.entries(TABLES)){
   if(answer.rows['more_'+name]){await full(name);continue;}
   for(const row of list(answer.rows[name])){
    const key=String(row[table.key]);
    if(table.keep&&!table.keep(row))delete data.rows[name][key];else data.rows[name][key]=row;
   }
  }
  for(const gone of list(answer.removed))if(data.rows[gone.table])delete data.rows[gone.table][gone.key];
 }
 data.asOf=answer.as_of;
}
function visitAreas(roles){
 if(roles.some(r=>['maintainer','district_director','pqd','cgd'].includes(r.role)||(r.role==='division_director'&&r.scope===DIVISION)))return null;
 return roles.filter(r=>r.role==='area_director'&&String(r.scope).startsWith(DIVISION)).map(r=>r.scope);
}
function guardVisits(){
 const none=Array.isArray(window.hdgVisitAreas)&&!window.hdgVisitAreas.length&&!!data;
 document.body.classList.toggle('hdg-no-visits',none);
 if(none&&location.hash==='#visit-reports')location.hash='#'+taskTargetForArea();
}
async function load(){
 const uid=api.account();if(!uid)return;
 if(data&&data.uid!==uid){data=null;window.hdgVisitAreas=[];}
 const cached=data||await cacheRead(uid);
 let roles=cached?.roles;
 try{roles=list((await api.request(RPC+'hdg_my_context',{}))?.roles).map(r=>({role:r.role,scope:r.scope}));}
 catch(error){if(!roles)throw error;}
 if(api.account()!==uid)return;
 /* a changed role or a new program year starts again with a full download */
 const same=cached&&cached.year===year()&&canon(cached.roles)===canon(roles);
 data=same?cached:{uid,roles,year:year(),asOf:null,rows:Object.fromEntries(Object.keys(TABLES).map(n=>[n,{}])),outbox:cached?.outbox||[],refused:cached?.refused||{},seen:{}};
 data.outbox||=[];data.refused||={};data.seen||={};
 const areas=visitAreas(roles),changed=canon(areas)!==canon(window.hdgVisitAreas);
 window.hdgVisitAreas=areas;
 guardVisits();
 if(changed&&location.hash==='#visit-reports')window.hdVisitsRoute?.();
 await download();
 await cacheWrite();
}

/* ---------- tables over the shared record ---------- */
const mark=(type,key,field)=>`${type}:${key}:${field||''}`;
/* not applied: an edit still waiting to be sent, or one the database refused (the shared record keeps it,
   until someone saves a newer table value) */
const held=(type,key,field,row)=>data.outbox.some(o=>o.type===type&&o.key===key&&o.field===field)||data.refused[mark(type,key,field)]===row.updated_at;
function fillProfiles(){
 const database=db.database;let filled=false;
 for(const row of Object.values(data.rows.hdg_clubs)){
  const dir=row.details?.directory;if(!dir)continue;
  const number=String(row.club_number).padStart(8,'0');
  const online=/online/i.test(dir.meeting_format||'')&&!/hybrid/i.test(dir.meeting_format||'');
  for(const [field,sources] of Object.entries(DIRECTORY)){
   if(field==='publicLocation'&&online)continue;
   const value=sources.map(s=>dir[s]).find(Boolean);
   if(!value||database.district87Profiles?.[number]?.[field])continue;
   database.district87Profiles=database.district87Profiles||{};
   (database.district87Profiles[number]=database.district87Profiles[number]||{})[field]=value;
   if(!derived.has(number))derived.set(number,{});
   derived.get(number)[field]=value;
   filled=true;
  }
 }
 return filled;
}
window.hdgDbStrip=out=>{
 const profiles=out.database?.district87Profiles;if(!profiles)return;
 for(const [number,fields] of derived){
  const p=profiles[number];if(!p)continue;
  for(const [field,value] of Object.entries(fields))if(p[field]===value)delete p[field];
  if(!Object.keys(p).length)delete profiles[number];
 }
};
function overlay(){
 if(!data||!base||!db?.database)return;
 let changed=false;
 const untouched=(club,field,value)=>base.clubs[club]&&base.clubs[club][field]===(value===undefined||value===null?undefined:canon(value));
 const set=(club,n,field,value)=>{
  if(!untouched(n,field,club[field])||canon(club[field]??null)===canon(value??null))return;
  if(value===null||value===undefined)delete club[field];else club[field]=clone(value);
  changed=true;
 };
 const byNumber=new Map(clubs().map(c=>[num(c.number),c]));
 for(const row of Object.values(data.rows.hdg_clubs)){
  const n=num(row.club_number),club=byNumber.get(n);
  if(!club||!row.updated_by)continue;
  if(!held('club',n,'name',row))set(club,n,'name',row.name);
  if(!held('club',n,'city',row))set(club,n,'city',row.city||'');
 }
 for(const row of Object.values(data.rows.hdg_club_leader_fields)){
  const n=num(row.club_number),club=byNumber.get(n);
  if(!club||!row.updated_by||row.year_start!==year()||KEPT_ELSEWHERE.has(row.field)||held('field',n,row.field,row))continue;
  set(club,n,row.field,row.value);
 }
 const latest=new Map();
 for(const row of Object.values(data.rows.hdg_leader_records).sort((a,b)=>a.updated_at<b.updated_at?-1:1)){
  if(row.details?.id)latest.set(row.details.id,row);
 }
 for(const [id,row] of latest){
  if(!row.updated_by||held('report',id,undefined,row))continue;
  const rows=db.database.reports=db.database.reports||[],at=rows.findIndex(r=>r.id===id);
  if((at<0?undefined:canon(rows[at]))!==base.reports[id])continue;
  if(row.details.removed){if(at>=0){rows.splice(at,1);changed=true;}}
  else if(at<0){rows.push(clone(row.details));changed=true;}
  else if(canon(rows[at])!==canon(row.details)){rows[at]=clone(row.details);changed=true;}
 }
 for(const row of Object.values(data.rows.hdg_agenda_templates)){
  if(row.version<2)continue;
  const item=list(db.database.agendaTemplateLibrary).find(t=>t.id===row.details?.id);
  if(!item||canon({...item,...row.details,name:row.name})===canon(item))continue;
  /* fromTable stops the app putting a built-in design's original name back */
  Object.assign(item,clone(row.details),{name:row.name,fromTable:true});changed=true;
 }
 if(fillProfiles()||changed)redraw();
 base=snapshot();
 /* these values came from the database: they are not an edit of the shared record */
 const q=cloud.queue;
 if(changed&&!q.pending&&!q.inflight&&!q.saving)q.baseline=cloud.signature(canonicalStoragePayload(db));
}
/* Redrawing recalculates some club figures (member counts), so the snapshot is taken after it:
   a recalculated figure is not something the person edited. */
function redraw(){try{render();}catch(error){console.warn('Table refresh could not redraw',error);}}
function refresh(){
 if(running){again=true;return running;}
 running=(async()=>{
  try{do{again=false;await load();if(saved)collect();overlay();}while(again);}
  catch(error){if(error.status!==401)console.warn('Database tables could not be read',error.message);}
  finally{running=null;}
  if(data?.outbox.length)send();
 })();
 return running;
}

/* ---------- saving ---------- */
const isoDay=v=>{
 const s=String(v||'').trim();if(/^\d{4}-\d{2}-\d{2}/.test(s))return s.slice(0,10);
 const d=new Date(s);if(!s||Number.isNaN(d.getTime()))return '';
 return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};
const newest=rows=>rows.reduce((max,r)=>r.updated_at>max?r.updated_at:max,'');
function queueOp(op){
 const at=data.outbox.findIndex(o=>o.type===op.type&&o.key===op.key&&o.field===op.field);
 /* a second edit of the same thing keeps the time the first one was based on */
 if(at>=0)data.outbox[at]={...op,loadedAt:data.outbox[at].loadedAt};else data.outbox.push(op);
}
/* What changed since the last look goes into the outbox, which survives a reload until it is sent. */
function collect(){
 if(!data||!base||data.uid!==api.account())return;
 saved=false;
 const now=snapshot(),prev=base;base=now;
 const loaded=newest(Object.values(data.rows.hdg_club_leader_fields));
 for(const [n,fields] of Object.entries(now.clubs)){
  const old=prev.clubs[n];if(!old)continue;
  for(const k of new Set([...Object.keys(fields),...Object.keys(old)])){
   if(fields[k]===old[k])continue;
   const value=fields[k]===undefined?null:JSON.parse(fields[k]);
   if(k==='name'||k==='city'){
    queueOp({type:'club',key:n,field:k,value:value??'',loadedAt:data.rows.hdg_clubs[n]?.updated_at||null});
   }else if(!KEPT_ELSEWHERE.has(k)&&/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(k)){
    const seen=data.seen[n]||'';
    queueOp({type:'field',key:n,field:k,value,loadedAt:(seen>loaded?seen:loaded)||null});
   }
  }
 }
 /* only reports this account may save: all, or its own Area's */
 const areas=window.hdgVisitAreas,mine=text=>!Array.isArray(areas)||areas.includes(JSON.parse(text).area);
 const gone=Object.keys(prev.reports).filter(id=>!(id in now.reports)&&mine(prev.reports[id]));
 /* many reports disappearing at once is a restore or reset, not someone deleting them */
 if(gone.length<=3)for(const id of gone)queueOp({type:'report',key:id,value:null});
 for(const [id,text] of Object.entries(now.reports))if(text!==prev.reports[id]&&mine(text))queueOp({type:'report',key:id,value:JSON.parse(text)});
}
const done=ops=>{data.outbox=data.outbox.filter(o=>!ops.includes(o));};
const recordOf=id=>Object.values(data.rows.hdg_leader_records).filter(r=>r.details?.id===id).sort((a,b)=>a.updated_at<b.updated_at?1:-1)[0];
/* the stored row an edit was aimed at */
const rowFor=o=>o.type==='club'?data.rows.hdg_clubs[o.key]:o.type==='report'?recordOf(o.key)
 :Object.values(data.rows.hdg_club_leader_fields).find(r=>num(r.club_number)===o.key&&r.year_start===year()&&r.field===o.field);
async function sendClub(n){
 const ops=data.outbox.filter(o=>o.type==='club'&&o.key===n),row=data.rows.hdg_clubs[n];
 if(!row)return done(ops);
 const answer=await request(RPC+'hdg_update_club',{p_club:n,p_patch:Object.fromEntries(ops.map(o=>[o.field,o.value])),p_expected_updated_at:ops[0].loadedAt});
 done(ops);
 if(!answer.applied)return;
 const late=list(answer.set_aside);
 for(const o of ops)if(!late.includes(o.field))row[o.field]=o.value;
 row.updated_at=answer.updated_at;row.updated_by=data.uid;
}
async function sendFields(n){
 const ops=data.outbox.filter(o=>o.type==='field'&&o.key===n).slice(0,60);
 const answer=await request(RPC+'hdg_save_club_leader_fields',{p_club:n,p_year:year(),p_fields:Object.fromEntries(ops.map(o=>[o.field,o.value])),
  p_loaded_at:ops.reduce((min,o)=>min===null||o.loadedAt===null?null:o.loadedAt<min?o.loadedAt:min,ops[0].loadedAt)});
 done(ops);
 if(answer.updated_at)data.seen[n]=answer.updated_at;
 const mine=new Set(ops.map(o=>o.field));
 for(const [id,row] of Object.entries(data.rows.hdg_club_leader_fields)){
  if(num(row.club_number)!==n||row.year_start!==year())continue;
  if(!(row.field in answer.fields))delete data.rows.hdg_club_leader_fields[id];
  else if(canon(row.value)!==canon(answer.fields[row.field])||mine.has(row.field)){row.value=answer.fields[row.field];row.updated_by=data.uid;}
 }
 /* someone saved first: their value is shown, with no message (rule 33) */
 const club=clubs().find(c=>num(c.number)===n);
 for(const k of list(answer.late)){
  if(!club)break;
  if(k in answer.fields)club[k]=clone(answer.fields[k]);else delete club[k];
 }
 if(list(answer.late).length){
  redraw();base=snapshot();
  cloud.queue.enqueue(canonicalStoragePayload(db));
 }
}
const saveRecord=async(id,scope,report,expected)=>{
 const answer=await request(RPC+'hdg_save_leader_record',{p_kind:'visit_report',p_id:id,p_year:scope.year,p_division:DIVISION,p_area:scope.area,p_club:scope.club,
  p_title:(String(report.subject||'').trim()||'Club visit · '+(report.clubName||scope.club)).slice(0,200),p_date:scope.date,p_details:report,p_expected_at:expected});
 data.rows.hdg_leader_records[answer.record.id]=answer.record;
 return answer;
};
const scopeOf=row=>({year:row.year_start,area:row.area_code,club:row.club_number,date:row.occurred_on});
async function sendReport(op){
 const row=recordOf(op.key),report=op.value;
 if(!report){
  if(row&&!row.details.removed)await saveRecord(row.id,scopeOf(row),{...row.details,removed:true},row.updated_at);
  return done([op]);
 }
 const club=num(report.clubNumber),date=isoDay(report.date)||isoDay(report.reportStartDate);
 if(!isNum(club)||!date)return done([op]);
 const d=new Date(date+'T00:00:00'),y=d.getFullYear()-(d.getMonth()<6?1:0);
 if(row&&row.club_number===club&&row.year_start===y){
  if(canon(row.details)!==canon(report))await saveRecord(row.id,{...scopeOf(row),date},report,row.updated_at);
 }else{
  const area=report.area||clubs().find(c=>num(c.number)===club)?.area;
  if(!area)return done([op]);
  if(row&&!row.details.removed)await saveRecord(row.id,scopeOf(row),{...row.details,removed:true},row.updated_at);
  await saveRecord(null,{year:y,area,club,date},report,null);
 }
 done([op]);
}
function send(){
 pushing=pushing.then(async()=>{
  if(!data||data.uid!==api.account())return;
  let sent=false;
  while(data&&data.outbox.length){
   const op=data.outbox[0],before=data.outbox.length;
   try{
    if(op.type==='field')await sendFields(op.key);
    else if(op.type==='club')await sendClub(op.key);
    else await sendReport(op);
    sent=true;
   }catch(error){
    /* refused (no rights, or not a valid record): the shared record keeps the edit, so stop retrying it */
    if(error.status===400||error.status===403){
     const refused=data.outbox.filter(o=>o.type===op.type&&o.key===op.key);
     for(const o of refused){const row=rowFor(o);if(row)data.refused[mark(o.type,o.key,o.field)]=row.updated_at;}
     done(refused);
     cloud.reportError?.(error);
    }else break; /* offline or signed out: kept for later */
   }
   if(data.outbox.length>=before)break;
  }
  await cacheWrite();
  if(sent)void refresh();
 }).catch(error=>console.warn('Database tables could not be saved',error.message));
 return pushing;
}
function push(){saved=true;collect();if(data?.outbox.length){void cacheWrite();send();}}

const enqueue=cloud.queue.enqueue.bind(cloud.queue);
cloud.queue.enqueue=async payload=>{await enqueue(payload);push();};
function start(tries=0){
 if(api.account())void refresh();else if(tries<40)setTimeout(()=>start(tries+1),250);
}
cloud.afterRemoteApply.push(()=>{
 if(data&&fillProfiles())redraw();
 base=snapshot();saved=false;
 setTimeout(start,0);
});
window.hdgVisitAreas=[];
window.addEventListener('hashchange',guardVisits);
window.addEventListener('online',()=>{if(data?.outbox.length)send();});
setInterval(()=>{if(!api.account())return;if(!data)void refresh();else if(data.outbox.length)send();},30000);
cloud.database={refresh,flush:()=>{collect();return send();},state:()=>data};
})();
