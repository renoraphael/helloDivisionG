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
    s = replace(s, 'class SyncQueue {', (HERE/'stage7-records.js').read_text()+"""
let stage7Shapes={},stage7Route=null;
function setMode(row){
 if(!row?.payload?.database||!['records','recovery'].includes(row.mode))throw new Error('Records are not available');
 stage7Route=row.mode==='records'?'hdg_stage7_apply':'hdg_stage7_resume';
 stage7Shapes=row.shapes;
}
async function sendRecords(job){
 if(!ready)throw Object.assign(new Error('Sign in required'),{status:401});
 if(!job.changes)throw Object.assign(new Error('Review the legacy draft first.'),{status:409});
 if(job.changes.length)await request('/rest/v1/rpc/'+stage7Route,{p_request_id:job.id,p_changes:job.changes});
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
  if(saved.request.changes.length)await request('/rest/v1/rpc/'+stage7Route,{p_request_id:saved.request.id,p_changes:saved.request.changes});
  if(!saved.payload){
   await markDraftsRecovered(saved);
   const fresh=await readState();Object.assign(row,fresh);
   recoveredDrafts=[];
  }else{
   // Keep the second edit if the device closed with two consecutive pending changes.
   const fresh=await readState();
   const ops=stage7Changes(saved.request.payload,saved.payload,fresh.shapes);
   if(ops.length)await request('/rest/v1/rpc/'+stage7Route,{p_request_id:saved.followId,p_changes:ops});
   await markDraftsRecovered(saved);
   Object.assign(row,await readState());
  }
 }""")
    s=replace(s,'let draft=saved?.owner===session.user.id?', 'let draft=recoveredDrafts.length&&saved?.owner===session.user.id?')
    s=replace(s, 'id:pendingId,payload,baseRevision:', 'id:pendingId,payload,followId:crypto.randomUUID(),baseRevision:')
    s=replace(s, 'module.exports={SyncQueue,', 'module.exports={setShapes:s=>{stage7Shapes=s;},SyncQueue,')
    if 'hdg_save_web_state' in s or 'hdg_sync_state' in s:
        raise ValueError('Unexpected legacy endpoint')
    return s


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--output',type=Path,required=True)
    args=parser.parse_args()
    with args.output.open('x') as file:
        file.write(web())
