const assert=require('node:assert/strict');
const {SyncQueue,setShapes}=require(require('node:path').resolve(process.argv[2]));
const diff=require('../app-patches/stage7-records.js');
(async()=>{
 const shapes={sharedSettings:'object',sources:'list'};
 setShapes(shapes);
 const start={database:{tlis:[{id:'s1',officerAttendance:{}}],clubs:[{number:'09000001',flag:false}]},settings:{theme:'a'}};
 const changed=structuredClone(start);
 changed.database.tlis[0].officerAttendance['9000001|t0000003|tli2']=true;
 changed.database.clubs[0].flag=true;
 changed.settings.theme='b';
 const changes=diff(start,changed,shapes);
 assert.deepEqual(changes.map(x=>x.type),['section','attendance','club']);
 assert.equal(changes[2].key,'9000001');
 let tried=0, saved, count=0;
 const ids=[], q=new SyncQueue({requestId:()=>String(++count),persist:async pending=>{
   saved=structuredClone({pending,inflight:q.inflight});
 },status:()=>{},send:async job=>{
   assert.deepEqual(saved.inflight.changes,job.changes);
   ids.push(job.id);
   if(++tried===1)throw Error('offline');
   return {revision:-1};
 }});
 q.reset(4,start);await q.enqueue(changed);await q.flush();
 assert.equal(saved.inflight.id,'1');
 const more=structuredClone(changed);more.settings.theme='c';
 await q.enqueue(more);await q.flush();
 assert.deepEqual(ids,['1','1','2']);
 assert.equal(q.snapshot(),null);
 assert.equal(q.revision,-1);
 const unsafe=structuredClone(more);unsafe.database.memberships=[{name:'Fixture'}];
 await q.enqueue(unsafe);await q.flush();
 assert(q.conflict);assert.deepEqual(q.snapshot(),unsafe);
 assert.equal(ids.length,3);
 console.log('Queue passed: persisted request, offline retry, follow-up edit, refresh and unsupported edit retention');
})().catch(e=>{console.error(e);process.exitCode=1});
