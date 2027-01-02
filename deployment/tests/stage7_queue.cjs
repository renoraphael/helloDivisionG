const assert=require('node:assert/strict');
const {SyncQueue,setShapes,useCurrentBackend,checkPreviousQueue}=require(require('node:path').resolve(process.argv[2]));
const diff=require('../app-patches/stage7-records.js');
(async()=>{
 const tag='<script id="hdg-cloud-adapter">';
 const wrapped=useCurrentBackend(tag+'archived_writer</script><footer>fixture</footer>');
 assert(!wrapped.includes('archived_writer')&&wrapped.includes('hdg_stage7_apply'));
 assert.equal(wrapped.split('</script>').length,2);
 new (require('node:vm').Script)(wrapped.slice(tag.length,wrapped.indexOf('</script>')));
 assert.throws(()=>useCurrentBackend(wrapped+wrapped));
 const old=globalThis.caches;
 try{
  let pending=[{}];
  globalThis.caches={match:async(url,options)=>{
   assert.equal(url,'https://hdg.invalid/data/fixture');
   assert.equal(options.cacheName,'hdg-data-v1');
   return {json:async()=>({uid:'fixture',outbox:pending})};
  }};
  await assert.rejects(checkPreviousQueue('fixture'),/still saved/);
  assert.equal(pending.length,1);
  pending=[];
  await checkPreviousQueue('fixture');
 }finally{globalThis.caches=old;}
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
 const added=structuredClone(start);
 added.database.tlis.push({id:'s2',name:'Demo',areas:'G1',date:'2026-12-03',round:'tli2',officerAttendance:{'9000001|t0000003|tli2':true}});
 const create=diff(start,added,shapes);
 assert.deepEqual(create.map(x=>x.type),['newEvent','attendance']);
 assert.equal(create[0].value.officerAttendance,undefined);
 assert.equal(create[1].key,'s2');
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
