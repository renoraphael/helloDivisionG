"""Build the unshipped, synthetic-only Stage 7 adapters. No production assets or tokens."""
from pathlib import Path
import argparse
import re

HERE = Path(__file__).resolve().parent


def replace(text, source, target):
    if text.count(source) != 1:
        raise ValueError('Source changed. Review the adapter before patching')
    return text.replace(source, target)


def web():
    s = (HERE.parents[1] / 'docs/cloud-sync.js').read_text()
    s, n = re.subn(r"const CONFIG=\{url:.*?\};", """const CONFIG={url:'https://oenawxeckerazwhvlpse.supabase.co',key:global.HDG_TEST_KEY};""",s)
    if n != 1:
        raise ValueError('Unexpected backend')
    # The launcher normally patches credentials only. An archived adapter would
    # start a second legacy writer. Replace the entire adapter in the preview.
    s = replace(s, '(function(global){', '(function stage7Adapter(global){')
    a=s.index(' const archived=html.slice(start,end);')
    b=s.index("/* The app",a)
    s=s[:a]+r""" if(html.indexOf(tag,start+tag.length)!==-1)throw Error('Duplicate cloud adapter');
 const source='('+stage7Adapter.toString()+')(window);';
 return html.slice(0,start)+tag+source.replace(/<\/script/gi,()=>'<'+String.fromCharCode(92)+'/script')+html.slice(end);
}
async function checkPreviousQueue(user){
 if(!global.caches)return;
 const hit=await global.caches.match('https://hdg.invalid/data/'+user,{cacheName:'hdg-data-v1'});
 if(!hit)return;
 const cached=await hit.json();
 if(cached.uid!==user||!Array.isArray(cached.outbox)||cached.outbox.length||Object.keys(cached.refused||{}).length)
  throw Error('Earlier dashboard edits need review on this device. They are still saved.');
}
"""+s[b:]
    s=replace(s," const row=await readState();\n const access="," await checkPreviousQueue(session.user.id);\n const row=await readState();\n const access=")
    s = replace(s, 'class SyncQueue {', (HERE/'stage7-records.js').read_text()+"""
let stage7Shapes={},stage7Route=null;
function setMode(row){
 if(!row?.payload?.database||!['records','recovery'].includes(row.mode))throw new Error('Records are not available');
 stage7Route=row.mode==='records'?'hdg_stage7_apply':'hdg_stage7_resume';
 stage7Shapes=row.shapes;
}
async function sendBatch(id,changes){
 const route=stage7Route;
 const body={p_request_id:id,p_changes:changes};
 try{return await request('/rest/v1/rpc/'+route,body);}
 catch(error){
  if(error.status!==403)throw error;
  // A mode change during an offline edit must not strand the queue.
  // Only retry after an authorized read confirms a different route.
  await readState();
  if(route===stage7Route)throw error;
  return request('/rest/v1/rpc/'+stage7Route,body);
 }
}
async function sendRecords(job){
 if(!ready)throw Object.assign(new Error('Sign in required'),{status:401});
 if(!job.changes)throw Object.assign(new Error('Review the legacy draft first.'),{status:409});
 if(job.changes.length)await sendBatch(job.id,job.changes);
 // A negative revision forces a fresh, scoped read after all outstanding jobs complete.
 return {revision:-1};
}
class SyncQueue {""")
    s = replace(s, 'this.inflight={payload:snapshot,revision:this.revision,id:this.requestId()};', """
     this.pending=snapshot;
     const changes=stage7Changes(JSON.parse(this.baseline),snapshot,stage7Shapes);
     this.inflight={payload:snapshot,revision:this.revision,id:this.requestId(),changes};
     this.pending=null;""")
    s = replace(s, 'const result=await this.send(job);','await this.persist(this.pending);const result=await this.send(job);')
    a=s.index('async function readState(){')
    b=s.index('async function persistPending',a)
    s=s[:a]+"""async function readState(){
 const row=await request('/rest/v1/rpc/hdg_stage7_state',{});
 setMode(row);
 return row;
}
"""+s[b:]
    a=s.index(' send:job=>')
    b=s.index(' persist:persistPending',a)
    s=s[:a]+" send:sendRecords,\n"+s[b:]
    s=replace(s, "const saved=recoveredDrafts[0];", """const saved=recoveredDrafts[0];
 if(saved?.request?.changes){
  if(saved.request.changes.length)await sendBatch(saved.request.id,saved.request.changes);
  if(!saved.payload){
   await markDraftsRecovered(saved);
   const fresh=await readState();Object.assign(row,fresh);
   recoveredDrafts=[];
  }else{
   // Keep the second edit if the device closed with two consecutive pending changes.
   const fresh=await readState();
   const ops=stage7Changes(saved.request.payload,saved.payload,fresh.shapes);
   if(ops.length)await sendBatch(saved.followId,ops);
   await markDraftsRecovered(saved);
   Object.assign(row,await readState());
  }
 }""")
    s=replace(s,'let draft=saved?.owner===session.user.id?', 'let draft=recoveredDrafts.length&&saved?.owner===session.user.id?')
    s=replace(s, 'id:pendingId,payload,baseRevision:', 'id:pendingId,payload,followId:crypto.randomUUID(),baseRevision:')
    s=replace(s, 'module.exports={SyncQueue,', 'module.exports={useCurrentBackend,checkPreviousQueue,setShapes:s=>{stage7Shapes=s;},SyncQueue,')
    if 'hdg_save_web_state' in s or 'hdg_sync_state' in s:
        raise ValueError('Unexpected legacy endpoint')
    return s


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--output',type=Path,required=True)
    args=parser.parse_args()
    with args.output.open('x') as file:
        file.write(web())
